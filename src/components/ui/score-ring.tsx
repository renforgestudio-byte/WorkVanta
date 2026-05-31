/**
 * Circular conic-gradient score ring — zero-JS, server-safe.
 *
 * Usage:
 * ```tsx
 * <ScoreRing value={82} />
 * ```
 */
export function ScoreRing({
  value,
  size = "md",
}: {
  /** 0–100 score */
  value: number;
  /** "sm" = 96px ring, "md" = 144px ring (default) */
  size?: "sm" | "md";
}) {
  const clamped = Math.max(0, Math.min(100, value));

  const grade =
    clamped >= 80 ? "Excellent"
    : clamped >= 60 ? "Good"
    : clamped >= 40 ? "Fair"
    : "Needs work";

  const gradeColor =
    clamped >= 80 ? "text-emerald-600"
    : clamped >= 60 ? "text-brand-blue"
    : clamped >= 40 ? "text-amber-600"
    : "text-red-600";

  const arcColor =
    clamped >= 80 ? "#10B981"
    : clamped >= 60 ? "#2563EB"
    : clamped >= 40 ? "#F59E0B"
    : "#EF4444";

  const outerClass = size === "sm" ? "h-24 w-24" : "h-36 w-36";
  const innerClass = size === "sm" ? "h-[72px] w-[72px]" : "h-[108px] w-[108px]";
  const valueClass = size === "sm" ? "text-xl" : "text-3xl";

  return (
    <div
      className={`relative flex items-center justify-center rounded-full ${outerClass}`}
      style={{
        background: `conic-gradient(${arcColor} 0 ${clamped}%, #F1F5F9 ${clamped}% 100%)`,
      }}
      role="img"
      aria-label={`Score: ${clamped}% — ${grade}`}
    >
      {/* White inner circle */}
      <div className={`absolute inset-[6px] rounded-full bg-brand-surface shadow-sm ${innerClass}`} />
      <div className="relative flex flex-col items-center justify-center">
        <div className={`font-bold tracking-tight text-brand-deep ${valueClass}`}>
          {clamped}%
        </div>
        <div className={`mt-0.5 text-[11px] font-semibold ${gradeColor}`}>
          {grade}
        </div>
      </div>
    </div>
  );
}
