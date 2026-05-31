"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { Sparkles, X } from "lucide-react";

interface BillingUpgradeModalProps {
  /** Value of `?upgrade=<reason>` that opens this dialog. */
  match: string;
  title?: string;
  description?: string;
  /** Suggested target plan or add-on (free-form label, e.g. "Business plan"). */
  recommendedLabel?: string;
  /** Link target for the upgrade CTA (default: /app/billing). */
  upgradeHref?: string;
  /** Custom CTA label. */
  upgradeLabel?: string;
}

/**
 * URL-driven upgrade prompt. Open by linking with `?upgrade=ai_limit` (etc.).
 * Pairs with the AI usage limit gate, plan_feature_limits, and AI add-on
 * surfaces. The actual checkout flow lives at /app/billing.
 *
 * Why no "Buy now" inside the modal? Stripe checkout requires Stripe to be
 * configured — surfacing that decision on a separate page lets us show the
 * SetupRequired state honestly when keys are missing.
 */
export function BillingUpgradeModal({
  match,
  title = "Upgrade required",
  description = "This feature isn't included in your current plan or add-on.",
  recommendedLabel,
  upgradeHref = "/app/billing",
  upgradeLabel = "View plans",
}: BillingUpgradeModalProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const closeBtn = useRef<HTMLButtonElement | null>(null);
  const open = params.get("upgrade") === match;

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
    sp.delete("upgrade");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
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
          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-brand-violet">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-brand-deep">{title}</h2>
            <p className="mt-1 text-sm text-brand-muted">{description}</p>
            {recommendedLabel ? (
              <p className="mt-2 text-xs font-medium text-brand-ink">
                Recommended: {recommendedLabel}
              </p>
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
        <div className="flex items-center justify-end gap-2 px-5 py-4">
          <button
            type="button"
            onClick={close}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-brand-subtle"
          >
            Not now
          </button>
          <Link
            href={upgradeHref}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-brand-violet px-4 text-sm font-medium text-white hover:opacity-95"
          >
            {upgradeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
