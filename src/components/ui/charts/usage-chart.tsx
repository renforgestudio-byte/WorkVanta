"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartEmptyState } from "./chart-empty-state";

interface UsageChartProps {
  /** Time-series points keyed by `xKey` with a `value` field. */
  data: { [k: string]: number | string }[];
  xKey?: string;
  yKey?: string;
  color?: string;
  height?: number;
  /** Format the Y-axis tick (e.g. "1.2k"). */
  yFormatter?: (n: number) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Sparkline-style area chart for usage panels (AI requests/day, calls/day,
 * messages/day). Compact, no legend, lightweight.
 */
export function UsageChart({
  data,
  xKey = "date",
  yKey = "value",
  color = "#5B2BFF",
  height = 120,
  yFormatter,
  emptyTitle = "No usage yet",
  emptyDescription,
}: UsageChartProps) {
  if (data.length === 0) {
    return (
      <div style={{ height }}>
        <ChartEmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey={xKey} tick={{ fontSize: 10 }} stroke="#94A3B8" />
          <YAxis
            tick={{ fontSize: 10 }}
            stroke="#94A3B8"
            tickFormatter={yFormatter}
            width={32}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          <Area
            type="monotone"
            dataKey={yKey}
            stroke={color}
            strokeWidth={2}
            fill="url(#usageFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
