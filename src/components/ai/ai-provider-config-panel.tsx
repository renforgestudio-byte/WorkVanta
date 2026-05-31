"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Plug,
  PlugZap,
  KeyRound,
} from "lucide-react";
import {
  upsertAiProviderSettings,
  deleteAiProviderSettings,
  testAiProviderConnection,
  type AiProviderCatalogRow,
  type AiModelCatalogRow,
  type WorkspaceAiProviderSettingsRow,
} from "@/app/actions/ai-providers";

interface AiProviderConfigPanelProps {
  provider: AiProviderCatalogRow;
  existing: WorkspaceAiProviderSettingsRow | undefined;
  models: AiModelCatalogRow[];
  byokConfigured: boolean;
}

/**
 * One card per provider. Shows current connection status, lets the user
 * paste a fresh API key, set a default model, test the connection, set as
 * workspace default, or disconnect.
 */
export function AiProviderConfigPanel({
  provider,
  existing,
  models,
  byokConfigured,
}: AiProviderConfigPanelProps) {
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState(existing?.endpoint_url ?? "");
  const [defaultModel, setDefaultModel] = useState(
    existing?.default_model_slug ?? models.find((m) => m.is_default)?.slug ?? ""
  );
  const [isDefault, setIsDefault] = useState(existing?.is_default ?? false);
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);
  const [busy, setBusy] = useState<"save" | "test" | "delete" | null>(null);
  const [feedback, setFeedback] = useState<
    | { kind: "ok"; message: string }
    | { kind: "err"; message: string }
    | null
  >(null);
  const [, startTransition] = useTransition();

  const requiresKey =
    provider.supports_byok && !provider.is_platform_default;

  function disabledReason(): string | null {
    if (!byokConfigured) return "BYOK is not enabled on this deployment.";
    if (provider.is_platform_default) return null;
    if (!apiKey && !existing) return "Paste an API key to save.";
    if (provider.requires_endpoint && !endpoint.trim() && !existing)
      return "This provider requires an endpoint URL.";
    return null;
  }

  async function onSave() {
    setFeedback(null);
    setBusy("save");
    startTransition(async () => {
      const res = await upsertAiProviderSettings({
        provider_slug: provider.slug,
        api_key: apiKey || undefined,
        endpoint_url: endpoint || undefined,
        default_model_slug: defaultModel || undefined,
        enabled,
        is_default: isDefault,
      });
      setBusy(null);
      if ("error" in res) {
        setFeedback({ kind: "err", message: res.error });
      } else {
        setApiKey("");
        setFeedback({ kind: "ok", message: "Settings saved." });
      }
    });
  }

  async function onTest() {
    if (!existing) return;
    setFeedback(null);
    setBusy("test");
    startTransition(async () => {
      const res = await testAiProviderConnection({
        provider_settings_id: existing.id,
      });
      setBusy(null);
      if ("error" in res) {
        setFeedback({ kind: "err", message: res.error });
      } else {
        setFeedback({
          kind: "ok",
          message: `Connected in ${res.data.latency_ms} ms.`,
        });
      }
    });
  }

  async function onDelete() {
    if (!existing) return;
    if (
      !confirm(
        `Remove ${provider.name} settings? Workspace AI calls will fall back to the platform default.`
      )
    )
      return;
    setFeedback(null);
    setBusy("delete");
    startTransition(async () => {
      const res = await deleteAiProviderSettings({ id: existing.id });
      setBusy(null);
      if ("error" in res)
        setFeedback({ kind: "err", message: res.error });
      else setFeedback({ kind: "ok", message: "Disconnected." });
    });
  }

  const statusBadge = (() => {
    if (!existing)
      return (
        <span className="rounded-full border border-brand-border bg-brand-subtle px-2 py-0.5 text-[11px] text-brand-muted">
          Not configured
        </span>
      );
    if (existing.status === "connected")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Connected
        </span>
      );
    if (existing.status === "error")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
          <AlertCircle className="h-3 w-3" />
          Error
        </span>
      );
    if (existing.status === "expired" || existing.status === "rate_limited")
      return (
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
          {existing.status.replace("_", " ")}
        </span>
      );
    return (
      <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-[11px] text-brand-muted">
        {existing.status.replace("_", " ")}
      </span>
    );
  })();

  return (
    <div className="card overflow-hidden">
      <header className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-brand-deep">
              {provider.name}
            </h3>
            {statusBadge}
            {existing?.is_default ? (
              <span className="rounded-full bg-brand-blue/10 px-2 py-0.5 text-[11px] font-medium text-brand-blue">
                Default
              </span>
            ) : null}
          </div>
          {provider.description ? (
            <p className="mt-0.5 text-xs text-brand-muted">
              {provider.description}
            </p>
          ) : null}
          {existing?.api_key_last4 ? (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-brand-muted">
              <KeyRound className="h-3 w-3" />
              Key on file ends in <code>{existing.api_key_last4}</code>
            </p>
          ) : null}
          {existing?.last_error ? (
            <p className="mt-1 text-[11px] text-rose-600">
              {existing.last_error}
            </p>
          ) : null}
        </div>
      </header>

      <div className="px-5 py-4">
        {provider.is_platform_default ? (
          <p className="text-sm text-brand-muted">
            Calls fall back to the WorkVanta-hosted AI when no workspace
            provider is set as default. No API key required from you.
          </p>
        ) : (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-brand-ink">
              API key
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  existing?.api_key_last4
                    ? `Stored — leave blank to keep (ends in …${existing.api_key_last4})`
                    : `Paste your ${provider.name} key`
                }
                disabled={!byokConfigured}
                className="input mt-1 h-9 w-full font-mono text-xs"
                autoComplete="off"
              />
            </label>

            {provider.requires_endpoint ? (
              <label className="block text-xs font-medium text-brand-ink">
                Endpoint URL
                <input
                  type="url"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder={
                    provider.default_endpoint ?? "https://..."
                  }
                  className="input mt-1 h-9 w-full text-xs"
                />
              </label>
            ) : null}

            <label className="block text-xs font-medium text-brand-ink">
              Default model
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="input mt-1 h-9 w-full text-xs"
              >
                <option value="">(use provider default)</option>
                {models.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.display_name ?? m.name}
                    {m.is_default ? " (default)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-brand-muted">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                Enabled
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                Set as workspace default
              </label>
            </div>
          </div>
        )}

        {feedback ? (
          <div
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              feedback.kind === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        {!byokConfigured && requiresKey ? (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            BYOK is not enabled on this deployment. Set{" "}
            <code>WORKSPACE_AI_KEY_ENC</code> in <code>.env.local</code> (use{" "}
            <code>openssl rand -base64 32</code>) and redeploy.
          </div>
        ) : null}
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-brand-border bg-brand-subtle px-5 py-3">
        {existing ? (
          <>
            <button
              type="button"
              onClick={onDelete}
              disabled={busy !== null}
              className="btn-secondary h-9 px-3 text-xs disabled:opacity-50"
            >
              {busy === "delete" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Disconnect
            </button>
            <button
              type="button"
              onClick={onTest}
              disabled={busy !== null || !provider.supports_byok}
              className="btn-secondary h-9 px-3 text-xs disabled:opacity-50"
            >
              {busy === "test" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlugZap className="h-3.5 w-3.5" />
              )}
              Test connection
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={onSave}
          disabled={busy !== null || Boolean(disabledReason())}
          title={disabledReason() ?? undefined}
          className="btn-primary h-9 px-3 text-xs disabled:opacity-50"
        >
          {busy === "save" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Plug className="h-3.5 w-3.5" />
          )}
          {existing ? "Update" : "Connect"}
        </button>
      </footer>
    </div>
  );
}
