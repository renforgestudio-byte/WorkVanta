import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DonutChart, type DonutSlice } from "@/components/ui/charts/donut-chart";
import { BarChart } from "@/components/ui/charts/bar-chart";
import { LineChart } from "@/components/ui/charts/line-chart";
import { FunnelChart, type FunnelStep } from "@/components/ui/charts/funnel-chart";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getReportsBreakdowns, getDashboardStats } from "@/lib/services";
import { formatCurrency } from "@/lib/utils";

export const metadata = { title: "Analytics" };

const PALETTE = ["#2563EB", "#5B2BFF", "#16C7D9", "#16A34A", "#F59E0B", "#EF4444"];

export default async function AnalyticsPage() {
  const ctx = await requireWorkspaceContext();
  const [breakdowns, stats] = await Promise.all([
    getReportsBreakdowns(ctx.workspace.id),
    getDashboardStats(ctx.workspace.id),
  ]);

  const leadSourceSlices: DonutSlice[] = breakdowns.leadSources.map((s, i) => ({
    label: s.source,
    value: s.total,
    color: PALETTE[i % PALETTE.length],
  }));

  const pipelineFunnel: FunnelStep[] = breakdowns.pipelineByStage.map((s) => ({
    label: s.stage,
    value: s.count,
    color: s.color,
    hint: s.value > 0 ? formatCurrency(s.value) : undefined,
  }));

  const conversionLeads = breakdowns.leadSources.map((s) => ({
    source: s.source,
    total: s.total,
    qualified: s.qualified,
    converted: s.converted,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Conversion, pipeline, and productivity trends across your workspace."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pipeline value" value={formatCurrency(stats.openDealValue)} />
        <Stat label="Won value" value={formatCurrency(stats.wonDealValue)} />
        <Stat label="Open deals" value={String(stats.openDeals)} />
        <Stat label="Active leads" value={String(stats.openLeads)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Lead sources" subtitle="Share of total leads by source" />
          <CardBody>
            <DonutChart
              data={leadSourceSlices}
              centerLabel={String(
                breakdowns.leadSources.reduce((s, x) => s + x.total, 0)
              )}
              centerHint="Total leads"
              emptyTitle="No leads yet"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Pipeline funnel" subtitle="Deal count by stage" />
          <CardBody>
            <FunnelChart steps={pipelineFunnel} emptyTitle="No pipeline data yet" />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Lead conversion" subtitle="Total → qualified → converted by source" />
          <CardBody>
            <BarChart
              data={conversionLeads}
              xKey="source"
              layout="vertical"
              height={280}
              series={[
                { key: "total", label: "Total", color: "#2563EB" },
                { key: "qualified", label: "Qualified", color: "#5B2BFF" },
                { key: "converted", label: "Converted", color: "#16A34A" },
              ]}
              emptyTitle="No lead data yet"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Billable hours" subtitle="Last 12 weeks" />
          <CardBody>
            <LineChart
              data={breakdowns.billabilityTrend as unknown as Record<string, number | string | null>[]}
              xKey="week"
              height={280}
              series={[
                { key: "billable", label: "Billable", color: "#16A34A" },
                { key: "non_billable", label: "Non-billable", color: "#94A3B8" },
                { key: "total", label: "Total", color: "#5B2BFF", dashed: true },
              ]}
              emptyTitle="No time entries in the last 90 days"
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-brand-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-brand-deep">{value}</div>
    </div>
  );
}
