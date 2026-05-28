import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface InsightPanelProps {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function InsightPanel({
  title,
  children,
  footer,
  className,
}: InsightPanelProps) {
  return (
    <div className={cn("card", className)}>
      <div className="border-b border-brand-border px-4 py-3">
        <h3 className="text-sm font-semibold text-brand-deep">{title}</h3>
      </div>
      <div className="space-y-3 p-4">{children}</div>
      {footer ? (
        <div className="border-t border-brand-border px-4 py-3 text-xs text-brand-muted">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

interface BreakdownRowProps {
  label: ReactNode;
  value: ReactNode;
  swatch?: string;
  percent?: number;
}

export function BreakdownRow({ label, value, swatch, percent }: BreakdownRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          {swatch ? (
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: swatch }}
            />
          ) : null}
          <span className="text-brand-ink">{label}</span>
        </div>
        <span className="font-medium text-brand-deep">{value}</span>
      </div>
      {typeof percent === "number" ? (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-violet"
            style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
