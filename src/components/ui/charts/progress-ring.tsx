interface ProgressRingProps {
  /** 0-100. Values outside are clamped. */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  /** Override the center text (defaults to "<value>%"). */
  centerText?: string;
}

/**
 * Round progress meter for usage cards and AI-limit indicators.
 * Pure SVG, no external dep.
 */
export function ProgressRing({
  value,
  size = 80,
  stroke = 8,
  color = "#5B2BFF",
  trackColor = "#E2E8F0",
  label,
  centerText,
}: ProgressRingProps) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={label ?? `${v}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${dash} ${c - dash}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-brand-deep text-sm font-semibold"
        >
          {centerText ?? `${Math.round(v)}%`}
        </text>
      </svg>
      {label ? (
        <span className="text-xs text-brand-muted">{label}</span>
      ) : null}
    </div>
  );
}
