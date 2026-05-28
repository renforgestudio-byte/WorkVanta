"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as ReLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartEmptyState } from "./chart-empty-state";

export interface LineSeries {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

interface LineChartProps {
  /** Array of arbitrary point objects keyed by `xKey` + each series.key. */
  data: Record<string, number | string | null>[];
  xKey: string;
  series: LineSeries[];
  height?: number;
  /** Hide built-in legend (e.g. when caller renders ChartLegend manually). */
  showLegend?: boolean;
  /** Y-axis tick formatter. */
  yFormatter?: (n: number) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Generic line chart. Pass any series config — colors, labels, dashed style.
 * The existing reports/charts.tsx kept domain-specific charts; this is the
 * primitive everything else builds on.
 */
export function LineChart({
  data,
  xKey,
  series,
  height = 260,
  showLegend = true,
  yFormatter,
  emptyTitle,
  emptyDescription,
}: LineChartProps) {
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
        <ReLineChart data={data} margin={{ top: 4, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11 }} stroke="#64748B" />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="#64748B"
            tickFormatter={yFormatter}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          {showLegend ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? "4 4" : undefined}
              dot={{ r: 2 }}
            />
          ))}
        </ReLineChart>
      </ResponsiveContainer>
    </div>
  );
}
