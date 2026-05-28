"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartEmptyState } from "./chart-empty-state";
import { ChartLegend } from "./chart-legend";

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSlice[];
  height?: number;
  /** Render slot in the donut hole (e.g. total label). */
  centerLabel?: string;
  centerHint?: string;
  /** Show built-in legend below the chart. */
  showLegend?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Generic donut chart. Pass any slice list with explicit colors. Use the
 * `centerLabel` slot for a metric (e.g. "$120k") and `centerHint` for the
 * label below it ("Pipeline value").
 */
export function DonutChart({
  data,
  height = 220,
  centerLabel,
  centerHint,
  showLegend = true,
  emptyTitle,
  emptyDescription,
}: DonutChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (data.length === 0 || total === 0) {
    return (
      <div style={{ height }}>
        <ChartEmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
                border: "1px solid #E2E8F0",
              }}
              formatter={(v: number, _name, props) => [v, props.payload.label]}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((slice, i) => (
                <Cell key={i} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {centerLabel || centerHint ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            {centerLabel ? (
              <p className="text-xl font-semibold text-brand-deep">
                {centerLabel}
              </p>
            ) : null}
            {centerHint ? (
              <p className="text-xs text-brand-muted">{centerHint}</p>
            ) : null}
          </div>
        ) : null}
      </div>
      {showLegend ? (
        <ChartLegend
          items={data.map((d) => ({
            label: d.label,
            color: d.color,
            value: d.value,
          }))}
        />
      ) : null}
    </div>
  );
}
