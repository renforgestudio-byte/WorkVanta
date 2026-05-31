"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, X, ArrowUpRight, BarChart3 } from "lucide-react";

// Module-level event bus — any component can trigger the modal without
// drilling props down. Mirrors the CommandPalette pattern.
interface LimitContext {
  feature?: string;
  resetDate?: string;
}
type Listener = (open: boolean, ctx: LimitContext) => void;
const listeners = new Set<Listener>();

export function openAiLimitReachedModal(ctx: LimitContext = {}) {
  listeners.forEach((l) => l(true, ctx));
}
export function closeAiLimitReachedModal() {
  listeners.forEach((l) => l(false, {}));
}

interface AiLimitReachedModalProps {
  /** Optional controlled open state. If omitted, modal listens to the
   * module-level event bus. */
  open?: boolean;
  onClose?: () => void;
  feature?: string;
  resetDate?: string;
}

/**
 * Shown when an AI request is refused because the workspace hit its action
 * limit (returned by consume_ai_usage with allowed=false). Mirrors V8 spec
 * copy: View Usage / Upgrade Add-on / Contact Sales.
 *
 * Mount once at AppShell level; trigger from anywhere with
 * `openAiLimitReachedModal({ feature, resetDate })`.
 */
export function AiLimitReachedModal(props: AiLimitReachedModalProps) {
  const controlled = props.open !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const [internalCtx, setInternalCtx] = useState<LimitContext>({});

  useEffect(() => {
    if (controlled) return;
    const listener: Listener = (next, ctx) => {
      setInternalOpen(next);
      if (next) setInternalCtx(ctx);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [controlled]);

  const open = controlled ? Boolean(props.open) : internalOpen;
  const onClose = controlled
    ? props.onClose ?? (() => {})
    : () => setInternalOpen(false);
  const feature = controlled ? props.feature : internalCtx.feature;
  const resetDate = controlled ? props.resetDate : internalCtx.resetDate;

  return <ModalBody open={open} onClose={onClose} feature={feature} resetDate={resetDate} />;
}

function ModalBody({
  open,
  onClose,
  feature,
  resetDate,
}: {
  open: boolean;
  onClose: () => void;
  feature?: string;
  resetDate?: string;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI usage limit reached"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-brand-deep">
                AI usage limit reached
              </h2>
              <p className="text-xs text-brand-muted">
                {feature ? `Feature: ${feature}` : "Workspace AI cap hit"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-brand-muted hover:text-brand-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 text-sm text-brand-ink">
          <p>
            You have reached your AI usage limit for this billing cycle.
            Upgrade your AI add-on or wait until your limit resets
            {resetDate ? (
              <>
                {" "}
                on <strong>{new Date(resetDate).toLocaleDateString()}</strong>.
              </>
            ) : (
              " next month."
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-brand-border bg-brand-subtle px-5 py-3 sm:flex-row sm:justify-end">
          <Link
            href="/app/billing/usage"
            className="btn-secondary h-9 px-3 text-sm"
            onClick={onClose}
          >
            <BarChart3 className="h-4 w-4" />
            View usage
          </Link>
          <Link
            href="/app/billing/add-ons"
            className="btn-primary h-9 px-3 text-sm"
            onClick={onClose}
          >
            <ArrowUpRight className="h-4 w-4" />
            Upgrade add-on
          </Link>
        </div>
      </div>
    </div>
  );
}
