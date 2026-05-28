import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AiUsageMeter } from "@/components/ai/ai-usage-meter";
import { AiProviderConfigPanel } from "@/components/ai/ai-provider-config-panel";
import {
  listAiProviders,
  listAiModels,
  listWorkspaceAiSettings,
  getAiUsageSnapshot,
} from "@/app/actions/ai-providers";
import { isAiByokConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export const dynamic = "force-dynamic";

export default async function AiProviderSettingsPage() {
  // Server-side workspace guard (consistent with rest of workspace pages).
  await requireWorkspaceContext();

  const [providers, models, settings, usage] = await Promise.all([
    listAiProviders(),
    listAiModels(),
    listWorkspaceAiSettings(),
    getAiUsageSnapshot("workspace"),
  ]);

  const byokConfigured = isAiByokConfigured();
  const settingsByProvider = new Map(settings.map((s) => [s.provider_slug, s]));
  const modelsByProvider = new Map<string, typeof models>();
  for (const m of models) {
    const arr = modelsByProvider.get(m.provider_slug) ?? [];
    arr.push(m);
    modelsByProvider.set(m.provider_slug, arr);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Provider"
        subtitle="Bring your own AI key, or use the WorkVanta platform default. Workspace owners and admins can manage providers."
      />

      {!byokConfigured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">BYOK setup required</p>
          <p className="mt-1 text-xs">
            Generate an envelope key and add it to{" "}
            <code className="rounded bg-white px-1 py-0.5">.env.local</code>:
          </p>
          <pre className="mt-2 overflow-x-auto rounded bg-white px-3 py-2 text-[11px] text-amber-900">
            {`WORKSPACE_AI_KEY_ENC=$(openssl rand -base64 32)`}
          </pre>
          <p className="mt-2 text-xs">
            Until this is set, API keys cannot be encrypted at rest and the
            &ldquo;Connect&rdquo; button is disabled for non-platform providers.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr,320px]">
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Available providers
          </h2>
          {providers.length === 0 ? (
            <div className="card px-5 py-8 text-center text-sm text-brand-muted">
              No providers in the catalog yet.
            </div>
          ) : (
            providers.map((p) => (
              <AiProviderConfigPanel
                key={p.slug}
                provider={p}
                existing={settingsByProvider.get(p.slug)}
                models={modelsByProvider.get(p.slug) ?? []}
                byokConfigured={byokConfigured}
              />
            ))
          )}
        </div>

        <aside className="space-y-4">
          {usage ? (
            <AiUsageMeter
              used={usage.current_actions}
              limit={usage.monthly_action_limit}
              tokens={usage.current_tokens}
              costCents={usage.current_cost_cents}
              alertThresholdPct={usage.alert_threshold_pct}
            />
          ) : (
            <div className="card px-5 py-5 text-sm">
              <div className="flex items-center gap-2 text-brand-deep">
                <Sparkles className="h-4 w-4 text-brand-blue" />
                <span className="font-semibold">No usage limit configured</span>
              </div>
              <p className="mt-2 text-xs text-brand-muted">
                A default workspace-scoped AI limit is created automatically for
                new workspaces. Existing workspaces created before this feature
                shipped won&apos;t have one until an admin sets it from this
                screen.
              </p>
            </div>
          )}

          <div className="card px-5 py-5 text-xs text-brand-muted">
            <p className="font-medium text-brand-ink">How BYOK works</p>
            <ul className="mt-2 space-y-1.5">
              <li>• Your API key is encrypted server-side with AES-256-GCM before it touches the database.</li>
              <li>• Only the last 4 characters are stored unencrypted for display.</li>
              <li>• Each AI feature call is metered and counted against your workspace limit.</li>
              <li>• If you reach your limit, requests fail with an upgrade prompt — they do not silently degrade.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
