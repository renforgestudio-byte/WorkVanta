import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PanelProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Optional hex colour for the left accent strip */
  accent?: string;
  /** Removes the default p-5 padding from the body — useful for full-bleed content */
  noPadding?: boolean;
  /** Tighter header padding */
  compact?: boolean;
  /** Optional footer slot rendered below the body with a top border */
  footer?: ReactNode;
  /** If true, hides the header border */
  seamless?: boolean;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  accent,
  noPadding,
  compact,
  footer,
  seamless,
}: PanelProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-sm transition-shadow hover:shadow-card",
        className
      )}
    >
      {/* Left accent strip */}
      {accent ? (
        <span
          className="absolute left-0 top-0 h-full w-1 rounded-l-xl"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />
      ) : null}

      {/* Header */}
      <div
        className={cn(
          "flex items-start justify-between gap-3",
          compact ? "min-h-[52px] px-4 py-3" : "min-h-[64px] px-5 py-4",
          !seamless && "border-b border-brand-border/70",
          accent && "pl-6"
        )}
      >
        <div className="min-w-0">
          <h2
            className={cn(
              "font-semibold leading-tight text-brand-deep",
              compact ? "text-[13px]" : "text-sm"
            )}
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs leading-5 text-brand-muted">{subtitle}</p>
          ) : null}
        </div>
        {action ? (
          <div className="shrink-0 pt-0.5">{action}</div>
        ) : null}
      </div>

      {/* Body */}
      <div
        className={cn(
          !noPadding && (compact ? "p-4" : "p-5"),
          accent && !noPadding && "pl-6"
        )}
      >
        {children}
      </div>

      {/* Footer */}
      {footer ? (
        <div className="border-t border-brand-border/60 bg-brand-subtle/60 px-5 py-3">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
