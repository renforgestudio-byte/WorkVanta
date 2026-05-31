import { cn } from "@/lib/utils";

export interface ProgressRowProps {
  label: string;
  detail?: string;
  value: number;
  /** Optional hex colour for the progress bar. Falls back to semantic colour based on value. */
  color?: string;
  /** Show/hide the percentage label. Defaults to true. */
  showPercent?: boolean;
  className?: string;
}

export function ProgressRow({
  label,
  detail,
  value,
  color,
  showPercent = true,
  className,
}: ProgressRowProps) {
  const clamped = Math.max(0, Math.min(100, value));

  const semanticColor =
    clamped >= 80
      ? "bg-emerald-500"
      : clamped >= 50
      ? "bg-brand-blue"
      : clamped >= 30
      ? "bg-amber-500"
      : "bg-red-400";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-brand-deep">{label}</div>
          {detail ? (
            <div className="truncate text-xs text-brand-muted">{detail}</div>
          ) : null}
        </div>
        {showPercent ? (
          <div className="shrink-0 text-sm font-bold tabular-nums text-brand-deep">
            {clamped}%
          </div>
        ) : null}
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/60">
        <div
          className={cn("h-full rounded-full transition-all duration-700", !color && semanticColor)}
          style={{
            width: `${clamped}%`,
            ...(color ? { backgroundColor: color } : {}),
          }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        />
      </div>
    </div>
  );
}
