interface SparklineProps {
  points: number[];
  color: string;
  className?: string;
}

function normalizePoints(points: number[]) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(max - min, 1);
  const step = 180 / Math.max(points.length - 1, 1);
  return points.map((point, index) => ({
    x: Math.round(index * step),
    y: Math.round(38 - ((point - min) / span) * 28),
  }));
}

export function Sparkline({ points, color, className }: SparklineProps) {
  const normalized = normalizePoints(points.length > 1 ? points : [0, points[0] ?? 0]);
  const linePath = normalized
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const last = normalized[normalized.length - 1];
  const first = normalized[0];
  const fillPath = `${linePath} L ${last?.x ?? 180} 46 L ${first?.x ?? 0} 46 Z`;
  const uid = color.replace(/[^a-z0-9]/gi, "");

  return (
    <svg
      viewBox="0 0 180 46"
      role="img"
      aria-label="Metric trend sparkline"
      className={className ?? "mt-4 h-10 w-full overflow-visible"}
    >
      <defs>
        <linearGradient id={`sg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill={`url(#sg-${uid})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last ? (
        <circle cx={last.x} cy={last.y} r="3.5" fill={color} stroke="white" strokeWidth="1.5" />
      ) : null}
    </svg>
  );
}
