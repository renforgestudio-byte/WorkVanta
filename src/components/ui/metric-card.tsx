import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface MetricCardProps {
  label: string;
  value: ReactNode;
  delta?: { value: number; positive?: boolean } | null;
  icon?: ReactNode;
  iconBg?: string;
  hint?: string;
  className?: string;
}

export function MetricCard({
  label,
  value,
  delta,
  icon,
  iconBg = "bg-blue-50 text-brand-blue",
  hint,
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "kpi-card relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-brand-blue/35 hover:shadow-elevated",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
          {label}
        </span>
        {icon ? (
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl",
              iconBg
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="text-2xl font-semibold leading-tight tracking-tight text-brand-deep">
        {value}
      </div>
      {delta || hint ? (
        <div className="flex min-h-5 flex-wrap items-center gap-2 text-xs text-brand-muted">
          {delta ? (
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-medium",
                delta.positive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              )}
            >
              {delta.positive ? "+" : ""}
              {delta.value}%
            </span>
          ) : null}
          {hint ? <span>{hint}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
