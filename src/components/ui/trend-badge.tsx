import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrendBadgeProps {
  /** Delta as a fractional change (e.g. 0.12 = +12%). */
  delta: number | null | undefined;
  /** When true, an increase is undesirable (e.g. churn) — colors flip. */
  invertColors?: boolean;
  label?: string;
  className?: string;
}

export function TrendBadge({
  delta,
  invertColors = false,
  label,
  className,
}: TrendBadgeProps) {
  if (delta === null || delta === undefined || !isFinite(delta)) {
    return (
      <span
        className={cn(
          "pill bg-slate-100 text-slate-600 ring-1 ring-slate-200",
          className
        )}
      >
        <Minus className="h-3 w-3" />
        <span>—</span>
      </span>
    );
  }

  const pct = Math.abs(delta) * 100;
  const formatted =
    pct >= 100 ? pct.toFixed(0) : pct >= 10 ? pct.toFixed(1) : pct.toFixed(2);

  const isUp = delta > 0;
  const isDown = delta < 0;
  const isFlat = delta === 0;

  const positive = invertColors ? isDown : isUp;
  const negative = invertColors ? isUp : isDown;

  const tone = isFlat
    ? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
    : positive
      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
      : negative
        ? "bg-red-50 text-red-700 ring-1 ring-red-100"
        : "bg-slate-100 text-slate-600 ring-1 ring-slate-200";

  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

  return (
    <span className={cn("pill", tone, className)} aria-label={label}>
      <Icon className="h-3 w-3" />
      <span>
        {isUp ? "+" : isDown ? "−" : ""}
        {formatted}%
      </span>
    </span>
  );
}
