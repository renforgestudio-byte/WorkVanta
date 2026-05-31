"use client";

import { useEffect, useRef } from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { PlugZap, ShieldCheck, X } from "lucide-react";

interface IntegrationConnectModalProps {
  /** `?connect=<provider>` opens this dialog. */
  provider: string;
  /** Display name shown in the title. */
  providerLabel: string;
  /** Scopes the OAuth flow will request, shown to the user before consent. */
  scopes?: string[];
  /** Server route that starts the OAuth flow (e.g. /api/oauth/google/start). */
  startHref: string;
  /** Optional copy below the scope list. */
  description?: string;
  /** When the integration isn't configured at the platform level. */
  setupRequiredMessage?: string;
  /** Whether platform OAuth is configured (gate the Connect button). */
  isConfigured: boolean;
}

/**
 * URL-driven OAuth consent preview. Shows the scope list before sending the
 * user to the provider, with a "Cancel" / "Continue to <Provider>" pair.
 *
 * When `isConfigured` is false (env keys missing), the Continue button is
 * replaced with a SetupRequired note — no fake OAuth redirect.
 */
export function IntegrationConnectModal({
  provider,
  providerLabel,
  scopes = [],
  startHref,
  description,
  setupRequiredMessage = "Connect this integration once your workspace admin has registered the OAuth app and added the credentials.",
  isConfigured,
}: IntegrationConnectModalProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const closeBtn = useRef<HTMLButtonElement | null>(null);
  const open = params.get("connect") === provider;

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  function close() {
    const sp = new URLSearchParams(params.toString());
    sp.delete("connect");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Connect ${providerLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={close}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-brand-surface shadow-2xl">
        <div className="flex items-start gap-3 border-b border-brand-border px-5 py-4">
          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-brand-blue">
            <PlugZap className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-brand-deep">
              Connect {providerLabel}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-brand-muted">{description}</p>
            ) : null}
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:bg-slate-100 hover:text-brand-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {scopes.length > 0 ? (
          <div className="space-y-2 border-b border-brand-border px-5 py-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
              <ShieldCheck className="h-3.5 w-3.5" />
              Permissions requested
            </div>
            <ul className="space-y-1 text-sm text-brand-ink">
              {scopes.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 rounded-full bg-brand-muted" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 px-5 py-4">
          <button
            type="button"
            onClick={close}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-brand-subtle"
          >
            Cancel
          </button>
          {isConfigured ? (
            <a
              href={startHref}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-brand-blue px-4 text-sm font-medium text-white hover:opacity-95"
            >
              Continue to {providerLabel}
            </a>
          ) : (
            <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {setupRequiredMessage}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
