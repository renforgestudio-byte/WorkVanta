"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface PipelineStage {
  id: string;
  name: string;
  value: number;
  dealCount: number;
  color: string;
  percent: number;
  valueLabel?: string;
  dealCountLabel?: string;
}

interface TooltipState {
  stage: PipelineStage & { pct: number };
  x: number;
  y: number;
}

interface PipelineFunnelChartProps {
  stages: PipelineStage[];
  total: number;
  totalLabel: string;
  className?: string;
}

/** Fallback gradient palette when stages don't have a color assigned. */
const PALETTE = [
  "#3B82F6", // blue-500
  "#6366F1", // indigo-500
  "#8B5CF6", // violet-500
  "#A855F7", // purple-500
  "#10B981", // emerald-500
  "#14B8A6", // teal-500
];

export function PipelineFunnelChart({
  stages,
  total,
  totalLabel,
  className,
}: PipelineFunnelChartProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const rows: PipelineStage[] =
    stages.length > 0
      ? stages
      : [
          {
            id: "__empty__",
            name: "Open Pipeline",
            value: total,
            dealCount: 0,
            color: "#3B82F6",
            percent: total > 0 ? 100 : 0,
            valueLabel: totalLabel,
            dealCountLabel: "0",
          },
        ];

  const visible = rows.slice(0, 6);
  const n = visible.length;

  // ── SVG coordinate space ────────────────────────────────────────────────
  const SVG_W = 240;
  const SEG_H = 38;   // height of each segment
  const GAP = 2;      // gap between segments (small — keeps them visually connected)
  const TOP_W = SVG_W;
  const BOT_W = SVG_W * 0.26; // funnel narrows to ~26% at bottom
  const SVG_H = n * SEG_H + Math.max(0, n - 1) * GAP;

  const segments = visible.map((stage, i) => {
    const color = stage.color || PALETTE[i % PALETTE.length];
    // Width of this segment's top and bottom edges
    const topWidth = TOP_W - (TOP_W - BOT_W) * (i / n);
    const botWidth = TOP_W - (TOP_W - BOT_W) * ((i + 1) / n);
    const tl = (SVG_W - topWidth) / 2;   // left-x of top edge
    const bl = (SVG_W - botWidth) / 2;   // left-x of bottom edge
    const y1 = i * (SEG_H + GAP);
    const y2 = y1 + SEG_H;
    // Trapezoid path: top-left → top-right → bottom-right → bottom-left
    const path = `M ${tl},${y1} L ${tl + topWidth},${y1} L ${bl + botWidth},${y2} L ${bl},${y2} Z`;
    const pct = total > 0 ? Math.round((stage.value / total) * 100) : stage.percent;
    return { ...stage, color, path, y1, y2, pct };
  });

  function handleMouseMove(
    seg: (typeof segments)[number],
    e: React.MouseEvent<SVGPathElement>
  ) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({ stage: seg, x: e.clientX - rect.left, y: e.clientY - rect.top });
    setHoveredId(seg.id);
  }

  function handleMouseLeave() {
    setTooltip(null);
    setHoveredId(null);
  }

  return (
    <div className={cn("flex items-start gap-5", className)}>
      {/* ── Funnel SVG ── */}
      <div ref={wrapRef} className="relative min-w-0 flex-1">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full"
          aria-label="Pipeline funnel"
          role="img"
        >
          {segments.map((seg) => (
            <path
              key={seg.id}
              d={seg.path}
              fill={seg.color}
              opacity={
                hoveredId === null || hoveredId === seg.id ? 1 : 0.45
              }
              style={{ transition: "opacity 0.15s" }}
              className="cursor-pointer"
              onMouseMove={(e) => handleMouseMove(seg, e)}
              onMouseLeave={handleMouseLeave}
              aria-label={`${seg.name}: ${seg.valueLabel ?? seg.value}`}
            />
          ))}
        </svg>

        {/* ── Floating tooltip ── */}
        {tooltip && (
          <div
            className="pointer-events-none absolute z-30 w-44 rounded-xl border border-brand-border bg-brand-surface p-3 shadow-xl"
            style={{
              left: Math.min(
                tooltip.x + 12,
                (wrapRef.current?.offsetWidth ?? 260) - 184
              ),
              top: Math.max(tooltip.y - 64, 4),
            }}
          >
            <div className="mb-1.5 flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: tooltip.stage.color }}
              />
              <span className="text-[11px] font-semibold text-brand-deep">
                {tooltip.stage.name}
              </span>
            </div>
            <div className="text-base font-bold tabular-nums text-brand-deep">
              {tooltip.stage.valueLabel ?? tooltip.stage.value}
            </div>
            <div className="mt-0.5 text-xs text-brand-muted">
              {tooltip.stage.pct}% of pipeline
              {tooltip.stage.dealCount > 0
                ? ` · ${
                    tooltip.stage.dealCountLabel ?? tooltip.stage.dealCount
                  } deal${tooltip.stage.dealCount !== 1 ? "s" : ""}`
                : ""}
            </div>
          </div>
        )}
      </div>

      {/* ── Legend ── */}
      <div className="w-[196px] shrink-0 space-y-1 self-center">
        {segments.map((seg) => (
          <div
            key={seg.id}
            className={cn(
              "grid cursor-pointer grid-cols-[8px_1fr_auto] items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-colors",
              hoveredId === seg.id
                ? "bg-slate-100"
                : "hover:bg-brand-subtle"
            )}
            onMouseEnter={() => setHoveredId(seg.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: seg.color }}
            />
            <span className="truncate text-brand-muted">{seg.name}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums text-brand-deep">
              {seg.valueLabel ?? seg.value}{" "}
              <span className="font-normal text-brand-muted">({seg.pct}%)</span>
            </span>
          </div>
        ))}
        {segments.length > 0 && (
          <div className="border-t border-brand-border px-2 pt-2 text-xs font-bold text-brand-deep">
            {totalLabel} total
          </div>
        )}
      </div>
    </div>
  );
}
