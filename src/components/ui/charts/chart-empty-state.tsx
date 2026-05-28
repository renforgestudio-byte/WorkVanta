import { LineChart } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Compact empty state for chart panels. Use *inside* a chart container so the
 * surrounding card height stays consistent whether data is present or not.
 */
export function ChartEmptyState({
  title = "No data yet",
  description,
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full min-h-[180px] flex-col items-center justify-center gap-2 text-center text-sm text-brand-muted",
        className
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-brand-muted">
        <LineChart className="h-4 w-4" />
      </div>
      <p className="font-medium text-brand-ink">{title}</p>
      {description ? <p className="max-w-xs text-xs">{description}</p> : null}
    </div>
  );
}
