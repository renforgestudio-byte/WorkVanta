import { Sparkles, AlertTriangle, Infinity as InfinityIcon } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

interface AiUsageMeterProps {
  /** Actions used in the current period. */
  used: number;
  /** Cap for the period; null = unlimited. */
  limit: number | null;
  /** Tokens used (informational). */
  tokens?: number;
  /** Estimated cost in cents (informational). */
  costCents?: number;
  /** Percentage threshold at which the bar turns amber. */
  alertThresholdPct?: number;
  className?: string;
  /** Compact (sidebar) vs full (settings page). */
  variant?: "compact" | "full";
}

/**
 * Shows AI action usage against the workspace limit.
 * Bar color shifts amber at threshold and rose when over limit.
 */
export function AiUsageMeter({
  used,
  limit,
  tokens,
  costCents,
  alertThresholdPct = 80,
  className,
  variant = "full",
}: AiUsageMeterProps) {
  const isUnlimited = limit === null;
  const pct = isUnlimited ? 0 : Math.min(100, Math.round((used / Math.max(limit, 1)) * 100));
  const over = !isUnlimited && used > limit;
  const warn = !isUnlimited && pct >= alertThresholdPct;

  const barColor = over
    ? "bg-rose-500"
    : warn
      ? "bg-amber-500"
      : "bg-brand-blue";

  if (variant === "compact") {
    return (
      <div className={cn("flex items-center gap-2 text-xs", className)}>
        <Sparkles className="h-3.5 w-3.5 text-brand-muted" />
        <div className="flex-1">
          <div className="flex items-baseline justify-between">
            <span className="font-medium text-brand-ink">AI usage</span>
            <span className="text-brand-muted">
              {isUnlimited ? (
                <span className="inline-flex items-center gap-0.5">
                  <InfinityIcon className="h-3 w-3" /> unlimited
                </span>
              ) : (
                `${formatNumber(used)} / ${formatNumber(limit)}`
              )}
            </span>
          </div>
          {!isUnlimited ? (
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn("h-full transition-all", barColor)}
                style={{ width: `${pct}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("card p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-blue" />
          <h3 className="text-sm font-semibold text-brand-deep">
            AI usage this period
          </h3>
        </div>
        {over ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
            <AlertTriangle className="h-3 w-3" />
            Limit reached
          </span>
        ) : warn ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
            <AlertTriangle className="h-3 w-3" />
            {pct}% used
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4">
        <div>
          <div className="text-xs text-brand-muted">Actions</div>
          <div className="mt-0.5 text-xl font-semibold text-brand-deep">
            {formatNumber(used)}
            {isUnlimited ? null : (
              <span className="ml-1 text-sm font-normal text-brand-muted">
                / {formatNumber(limit)}
              </span>
            )}
          </div>
        </div>
        {tokens != null ? (
          <div>
            <div className="text-xs text-brand-muted">Tokens</div>
            <div className="mt-0.5 text-xl font-semibold text-brand-deep">
              {formatNumber(tokens)}
            </div>
          </div>
        ) : null}
        {costCents != null ? (
          <div>
            <div className="text-xs text-brand-muted">Est. cost</div>
            <div className="mt-0.5 text-xl font-semibold text-brand-deep">
              ${(costCents / 100).toFixed(2)}
            </div>
          </div>
        ) : null}
      </div>

      {!isUnlimited ? (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn("h-full transition-all", barColor)}
            style={{ width: `${pct}%` }}
            aria-label={`${pct}% of AI action limit used`}
          />
        </div>
      ) : (
        <div className="mt-4 inline-flex items-center gap-1 text-xs text-brand-muted">
          <InfinityIcon className="h-3.5 w-3.5" />
          No usage limit configured for this workspace.
        </div>
      )}
    </div>
  );
}
