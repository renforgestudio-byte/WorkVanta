interface ProgressRowProps {
  label: string;
  detail?: string;
  value: number;
}

export function ProgressRow({ label, detail, value }: ProgressRowProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const barColor =
    clamped >= 80
      ? "bg-emerald-500"
      : clamped >= 50
        ? "bg-brand-blue"
        : clamped >= 30
          ? "bg-amber-500"
          : "bg-red-400";

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-brand-deep">{label}</div>
          {detail ? (
            <div className="truncate text-xs text-brand-muted">{detail}</div>
          ) : null}
        </div>
        <div className="shrink-0 tabular-nums text-sm font-semibold text-brand-deep">
          {clamped}%
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
