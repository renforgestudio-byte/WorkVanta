import { cn } from "@/lib/utils";

export interface LegendItem {
  label: string;
  color: string;
  value?: string | number;
}

/**
 * Standalone legend (chip row) used by donut/funnel/progress charts where
 * Recharts' built-in legend doesn't fit the dashboard look.
 */
export function ChartLegend({
  items,
  align = "start",
  className,
}: {
  items: LegendItem[];
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const alignClass =
    align === "center"
      ? "justify-center"
      : align === "end"
        ? "justify-end"
        : "justify-start";
  return (
    <ul
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5",
        alignClass,
        className
      )}
    >
      {items.map((it) => (
        <li
          key={it.label}
          className="flex items-center gap-2 text-xs text-brand-ink"
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: it.color }}
            aria-hidden
          />
          <span className="font-medium">{it.label}</span>
          {it.value !== undefined ? (
            <span className="text-brand-muted">{it.value}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
