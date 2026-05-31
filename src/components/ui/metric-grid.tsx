import { cn } from "@/lib/utils";
import { MetricCard, type MetricCardProps } from "./metric-card";

// Re-export so pages can use a single import for both components
export { MetricCard } from "./metric-card";
export type { MetricCardProps } from "./metric-card";

export type MetricGridItem = MetricCardProps & {
  /** Optional key override. Falls back to `label`. */
  id?: string;
};

interface MetricGridProps {
  metrics: MetricGridItem[];
  /**
   * Number of columns on ≥sm viewports.
   * - 2  → always 2 cols
   * - 3  → 2 on sm, 3 on lg
   * - 4  → 2 on sm, 4 on lg   (default)
   * - 5  → 2 on sm, 5 on xl
   */
  cols?: 2 | 3 | 4 | 5;
  className?: string;
}

const COL_CLASSES: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 xl:grid-cols-5",
};

/**
 * Renders a responsive grid of MetricCards.
 *
 * Usage:
 * ```tsx
 * <MetricGrid
 *   metrics={[
 *     { label: "Total Leads", value: "256", icon: <Users />, iconBg: "bg-blue-100 text-blue-600", sparklineColor: "#2563EB" },
 *     { label: "Qualified",  value: "42",  icon: <TrendingUp />, iconBg: "bg-emerald-100 text-emerald-600" },
 *   ]}
 * />
 * ```
 */
export function MetricGrid({ metrics, cols = 4, className }: MetricGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-4",
        COL_CLASSES[cols] ?? COL_CLASSES[4],
        className
      )}
    >
      {metrics.map((m, i) => (
        <MetricCard key={m.id ?? m.label ?? String(i)} {...m} />
      ))}
    </div>
  );
}
