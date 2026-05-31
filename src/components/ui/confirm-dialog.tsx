"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AlertTriangle, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  /** URL search param that opens this dialog. */
  paramName?: string;
  /** Value(s) of the param that match this dialog. */
  match: string | string[];
  title: string;
  description?: string;
  /** Body. Render the form/action button here. The dialog handles cancel. */
  children: ReactNode;
  tone?: "danger" | "warning";
}

/**
 * URL-driven confirm modal. Use for destructive actions (delete, archive, etc.)
 * Open by linking to `?confirm=<value>`. The dialog body must contain its own
 * submit button — a form whose action handles the mutation, then `redirect()`s
 * back to the list view.
 */
export function ConfirmDialog({
  paramName = "confirm",
  match,
  title,
  description,
  children,
  tone = "danger",
}: ConfirmDialogProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const current = params.get(paramName);
  const matches = Array.isArray(match) ? match : [match];
  const open = current !== null && matches.includes(current);
  const closeBtn = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      closeBtn.current?.focus();
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [open]);

  if (!open) return null;

  function close() {
    const sp = new URLSearchParams(params.toString());
    sp.delete(paramName);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const toneStyles =
    tone === "danger"
      ? "bg-red-100 text-red-700"
      : "bg-amber-100 text-amber-700";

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
      <div
        className={cn(
          "relative w-full max-w-md overflow-hidden rounded-2xl bg-brand-surface shadow-2xl"
        )}
      >
        <div className="flex items-start gap-3 border-b border-brand-border px-5 py-4">
          <div
            className={cn(
              "mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl",
              toneStyles
            )}
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-brand-deep">{title}</h2>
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
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
