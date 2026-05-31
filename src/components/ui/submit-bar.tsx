import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { SubmitButton } from "./submit-button";

interface SubmitBarProps {
  /** Primary submit button label. */
  label?: string;
  /** Pending-state label. */
  pendingLabel?: string;
  /** Optional cancel target (href). When set, renders a Cancel link. */
  cancelHref?: string;
  /** Override the cancel label. */
  cancelLabel?: string;
  /** Sticky to the bottom of the parent. */
  sticky?: boolean;
  /** Slot for extra buttons (e.g. "Save as draft") rendered before submit. */
  extra?: ReactNode;
  className?: string;
}

/**
 * Standard form footer. Renders [extra slot] [Cancel] [Submit].
 * Use at the end of every form so spacing and tab order are consistent.
 */
export function SubmitBar({
  label = "Save",
  pendingLabel,
  cancelHref,
  cancelLabel = "Cancel",
  sticky,
  extra,
  className,
}: SubmitBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 border-t border-brand-border pt-4 sm:flex-row sm:items-center sm:justify-end",
        sticky &&
          "sticky bottom-0 -mx-5 -mb-5 bg-brand-surface px-5 pb-5 sm:-mx-6 sm:-mb-6 sm:px-6 sm:pb-6",
        className
      )}
    >
      {extra}
      {cancelHref ? (
        <Link
          href={cancelHref}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-brand-subtle"
        >
          {cancelLabel}
        </Link>
      ) : null}
      <SubmitButton pendingLabel={pendingLabel}>{label}</SubmitButton>
    </div>
  );
}
