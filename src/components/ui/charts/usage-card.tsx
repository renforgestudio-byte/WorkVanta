import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ProgressRing } from "./progress-ring";

interface UsageCardProps {
  label: string;
  used: number;
  limit: number | null;
  /** Optional unit suffix shown next to "used / limit". */
  unit?: string;
  /** Optional action (e.g. <Link href="/billing/add-ons">Upgrade</Link>). */
  action?: ReactNode;
  /** Hide the ring; render a bar + counts only. */
  variant?: "ring" | "bar";
  className?: string;
}

/**
 * Reusable usage card used by AI limits, plan storage limits, contact limits,
 * and any meter where current vs. cap matters. When `limit` is null we treat
 * the cap as unlimited (Enterprise contract) and render an open meter.
 */
export function UsageCard({
  label,
  used,
  limit,
  unit,
  action,
  variant = "ring",
  className,
}: UsageCardProps) {
  const unlimited = limit === null;
  const pct = unlimited || !limit ? 0 : Math.min((used / limit) * 100, 100);
  const overage = !unlimited && limit !== null && used >= limit;
  const nearLimit = !unlimited && limit !== null && used / limit >= 0.8;
  const color = overage ? "#EF4444" : nearLimit ? "#F59E0B" : "#5B2BFF";

  return (
    <div
      className={cn(
        "card flex items-center gap-4 p-4",
        overage && "border-red-200",
        nearLimit && !overage && "border-amber-200",
        className
      )}
    >
      {variant === "ring" ? (
        <ProgressRing
          value={pct}
          color={color}
          size={64}
          stroke={6}
          centerText={unlimited ? "∞" : `${Math.round(pct)}%`}
        />
      ) : (
        <div className="hidden h-2 w-20 overflow-hidden rounded-full bg-slate-100 sm:block">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
      )}
      <div className="flex-1 space-y-0.5">
        <p className="text-xs font-medium text-brand-muted">{label}</p>
        <p className="text-sm text-brand-deep">
          <span className="text-base font-semibold">{used.toLocaleString()}</span>
          <span className="text-brand-muted">
            {unlimited ? " used" : ` / ${(limit ?? 0).toLocaleString()}`}
            {unit ? ` ${unit}` : ""}
          </span>
        </p>
        {overage ? (
          <p className="text-xs font-medium text-red-700">Limit reached</p>
        ) : nearLimit ? (
          <p className="text-xs font-medium text-amber-700">Near limit</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
