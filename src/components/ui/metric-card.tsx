import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { TrendingUp, TrendingDown, Info, ArrowUpRight, Minus } from "lucide-react";
import Link from "next/link";
import { Sparkline } from "./sparkline";

export interface MetricCardProps {
  label: string;
  value: ReactNode;
  /** Percentage delta. Positive shows green, negative shows red. */
  delta?: { value: number; positive?: boolean } | null;
  /** Lucide icon node */
  icon?: ReactNode;
  /** Tailwind bg + text classes for icon container, e.g. "bg-blue-100 text-blue-600" */
  iconBg?: string;
  /** Secondary label below the delta badge */
  hint?: string;
  /** Tooltip text shown on the info (?) icon */
  tooltip?: string;
  className?: string;
  /** Makes the whole card a link */
  href?: string;
  /** Raw data points for the sparkline. Only rendered when it forms a real trend. */
  sparklinePoints?: number[];
  /** Hex or Tailwind-safe colour for sparkline / progress accent */
  sparklineColor?: string;
  /**
   * 0–100 progress value. When set, renders a progress bar (with the accent
   * colour) instead of a sparkline — the right visual for completion metrics.
   */
  progress?: number;
}

/** A sparkline is only meaningful when there are ≥2 points with real variation. */
function hasMeaningfulTrend(points?: number[]): points is number[] {
  if (!points || points.length < 2) return false;
  const distinct = new Set(points);
  if (distinct.size < 2) return false; // flat line — not a trend
  return points.some((p) => p !== 0); // all-zero — nothing to show
}

export function MetricCard({
  label,
  value,
  delta,
  icon,
  iconBg = "bg-blue-50 text-brand-blue",
  hint,
  tooltip,
  className,
  href,
  sparklinePoints,
  sparklineColor = "#2563EB",
  progress,
}: MetricCardProps) {
  const isPositive = delta ? (delta.positive ?? delta.value >= 0) : false;
  const isNeutral = delta ? delta.value === 0 : false;
  const showSparkline = progress === undefined && hasMeaningfulTrend(sparklinePoints);
  const showProgress = progress !== undefined;
  const clampedProgress = showProgress
    ? Math.max(0, Math.min(100, progress))
    : 0;

  const inner = (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-brand-border bg-brand-surface p-5 shadow-card transition-all duration-200",
        href
          ? "cursor-pointer hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-elevated"
          : "hover:shadow-card",
        className
      )}
    >
      {/* Top row: label + icon */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
            {label}
          </span>
          {tooltip ? (
            <span
              className="shrink-0 cursor-help text-brand-muted/50 transition-colors hover:text-brand-muted"
              title={tooltip}
              aria-label={tooltip}
            >
              <Info className="h-3 w-3" />
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {icon ? (
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-xl shadow-sm",
                iconBg
              )}
            >
              {icon}
            </span>
          ) : null}
          {href ? (
            <ArrowUpRight className="h-4 w-4 text-brand-muted opacity-0 transition-opacity group-hover:opacity-100" />
          ) : null}
        </div>
      </div>

      {/* Value */}
      <div className="mt-2.5 text-[26px] font-semibold leading-none tracking-tight text-brand-deep">
        {value}
      </div>

      {/* Delta + hint */}
      {delta || hint ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-brand-muted">
          {delta ? (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
                isNeutral
                  ? "bg-slate-100 text-slate-600"
                  : isPositive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-600"
              )}
            >
              {isNeutral ? (
                <Minus className="h-3 w-3" />
              ) : isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {isPositive && !isNeutral ? "+" : ""}
              {delta.value}%
            </span>
          ) : null}
          {hint ? <span className="truncate">{hint}</span> : null}
        </div>
      ) : null}

      {/* Bottom visual — progress bar, real-trend sparkline, or clean spacer */}
      {showProgress ? (
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between pb-1.5 text-[10px] font-medium text-brand-muted">
            <span>Progress</span>
            <span className="tabular-nums">{clampedProgress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-brand-subtle ring-1 ring-brand-border/50">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${clampedProgress}%`,
                backgroundColor: sparklineColor,
              }}
            />
          </div>
        </div>
      ) : showSparkline ? (
        <Sparkline
          points={sparklinePoints!}
          color={sparklineColor}
          className="mt-auto h-10 w-full overflow-visible pt-3"
        />
      ) : (
        <div className="mt-auto" aria-hidden="true" />
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full" aria-label={label}>
        {inner}
      </Link>
    );
  }
  return inner;
}
