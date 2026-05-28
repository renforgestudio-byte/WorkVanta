"use client";

import {
  Bar,
  BarChart as ReBarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartEmptyState } from "./chart-empty-state";

export interface BarSeries {
  key: string;
  label: string;
  color: string;
  /** Optional per-row color override map keyed by xKey value. */
  perRowColors?: Record<string, string>;
}

interface BarChartProps {
  data: Record<string, number | string | null>[];
  xKey: string;
  series: BarSeries[];
  /** "vertical" = horizontal bars; "horizontal" = vertical bars (default). */
  layout?: "horizontal" | "vertical";
  height?: number;
  stacked?: boolean;
  showLegend?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function BarChart({
  data,
  xKey,
  series,
  layout = "horizontal",
  height = 260,
  stacked,
  showLegend = true,
  emptyTitle,
  emptyDescription,
}: BarChartProps) {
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
        <ReBarChart
          data={data}
          layout={layout === "vertical" ? "vertical" : "horizontal"}
          margin={{ top: 4, right: 8, left: layout === "vertical" ? 16 : 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          {layout === "vertical" ? (
            <>
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748B" />
              <YAxis
                type="category"
                dataKey={xKey}
                tick={{ fontSize: 12 }}
                stroke="#64748B"
                width={120}
              />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} tick={{ fontSize: 11 }} stroke="#64748B" />
              <YAxis tick={{ fontSize: 11 }} stroke="#64748B" />
            </>
          )}
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          {showLegend ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              stackId={stacked ? "stack" : undefined}
              radius={[6, 6, 0, 0]}
            >
              {s.perRowColors
                ? data.map((row, i) => {
                    const k = String(row[xKey]);
                    const color = s.perRowColors?.[k] ?? s.color;
                    return <Cell key={i} fill={color} />;
                  })
                : null}
            </Bar>
          ))}
        </ReBarChart>
      </ResponsiveContainer>
    </div>
  );
}
