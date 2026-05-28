"use client";

import { ChartEmptyState } from "./chart-empty-state";

export interface FunnelStep {
  label: string;
  value: number;
  color: string;
  /** Optional secondary metric (e.g. "$120k won"). */
  hint?: string;
}

interface FunnelChartProps {
  steps: FunnelStep[];
  /** Format the conversion % between consecutive steps. Defaults to "n%". */
  formatPercent?: (n: number) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * SVG-free funnel using flexbox + percentage widths. Each row is wider in
 * proportion to its value relative to the largest step. The drop-off ratio
 * between consecutive steps is shown to the right.
 *
 * We use this instead of `recharts/Funnel` because the recharts component
 * doesn't allow the per-step hint copy V8 dashboards rely on.
 */
export function FunnelChart({
  steps,
  formatPercent = (n) => `${Math.round(n)}%`,
  emptyTitle,
  emptyDescription,
}: FunnelChartProps) {
  if (steps.length === 0 || steps.every((s) => s.value === 0)) {
    return (
      <div className="h-[200px]">
        <ChartEmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  const max = Math.max(...steps.map((s) => s.value));
  return (
    <ol className="space-y-2">
      {steps.map((step, i) => {
        const width = max > 0 ? Math.max((step.value / max) * 100, 6) : 6;
        const prev = i > 0 ? steps[i - 1].value : null;
        const drop =
          prev !== null && prev > 0 ? (step.value / prev) * 100 : null;
        return (
          <li key={step.label} className="flex items-center gap-3">
            <div className="w-32 shrink-0 text-xs font-medium text-brand-ink">
              {step.label}
            </div>
            <div className="flex-1">
              <div
                className="flex h-9 items-center justify-end rounded-r-md px-3 text-xs font-semibold text-white"
                style={{ width: `${width}%`, backgroundColor: step.color }}
              >
                {step.value}
              </div>
            </div>
            <div className="w-28 shrink-0 text-right text-xs text-brand-muted">
              {step.hint ?? (drop !== null ? formatPercent(drop) : null)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
