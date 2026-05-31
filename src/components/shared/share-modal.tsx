"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, Copy, Link2, Share2, X } from "lucide-react";

interface ShareModalProps {
  /** The `?share=<match>` value that opens this dialog. */
  match: string;
  title?: string;
  /** URL to share. Defaults to the current page URL. */
  shareUrl?: string;
}

export function ShareModal({
  match,
  title = "Share",
  shareUrl,
}: ShareModalProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  const open = params.get("share") === match;
  const url = shareUrl ?? (typeof window !== "undefined" ? window.location.href : "");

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
    sp.delete("share");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function copyLink() {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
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
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-brand-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
            <Share2 className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-brand-deep">{title}</h2>
            <p className="text-xs text-brand-muted">Share this page with others</p>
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

        {/* Body */}
        <div className="space-y-4 px-5 py-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
              Page link
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-brand-border bg-brand-subtle px-3 py-2.5">
              <Link2 className="h-4 w-4 shrink-0 text-brand-muted" />
              <span className="min-w-0 flex-1 truncate text-sm text-brand-ink">
                {url}
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-brand-surface px-3 py-1.5 text-xs font-semibold text-brand-ink ring-1 ring-brand-border transition hover:bg-brand-subtle"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-brand-border bg-brand-subtle px-4 py-3 text-xs text-brand-muted">
            Anyone with this link who has access to the workspace can view this page.
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-brand-border px-5 py-4">
          <button
            type="button"
            onClick={close}
            className="btn-secondary h-9 px-4 text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
