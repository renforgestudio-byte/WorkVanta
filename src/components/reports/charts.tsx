"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

interface LeadSource {
  source: string;
  total: number;
  qualified: number;
  converted: number;
  value: number;
}

interface StagePoint {
  stage: string;
  color: string;
  count: number;
  value: number;
  won: number;
}

interface WeekPoint {
  week: string;
  billable: number;
  non_billable: number;
  total: number;
}

export function LeadSourceChart({ data }: { data: LeadSource[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-brand-muted">
        No lead data yet — sources will appear here as leads come in.
      </p>
    );
  }
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748B" />
          <YAxis
            dataKey="source"
            type="category"
            width={110}
            tick={{ fontSize: 12 }}
            stroke="#64748B"
          />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="total" name="Total leads" fill="#2563EB" radius={[0, 4, 4, 0]} />
          <Bar dataKey="qualified" name="Qualified" fill="#5B2BFF" radius={[0, 4, 4, 0]} />
          <Bar dataKey="converted" name="Converted" fill="#16A34A" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PipelineFunnelChart({ data }: { data: StagePoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-brand-muted">
        No pipeline data yet.
      </p>
    );
  }
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="stage" tick={{ fontSize: 11 }} stroke="#64748B" />
          <YAxis tick={{ fontSize: 11 }} stroke="#64748B" />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          <Bar dataKey="count" name="Deals" radius={[6, 6, 0, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BillabilityTrendChart({ data }: { data: WeekPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-brand-muted">
        No time entries in the last 90 days.
      </p>
    );
  }
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="#64748B" />
          <YAxis tick={{ fontSize: 11 }} stroke="#64748B" />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="billable"
            name="Billable hours"
            stroke="#16A34A"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="non_billable"
            name="Non-billable"
            stroke="#94A3B8"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="total"
            name="Total"
            stroke="#5B2BFF"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
