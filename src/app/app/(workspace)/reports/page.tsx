import {
  BarChart3,
  Briefcase,
  ListTodo,
  Target,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getDashboardStats, getReportsBreakdowns } from "@/lib/services";
import {
  BillabilityTrendChart,
  LeadSourceChart,
  PipelineFunnelChart,
} from "@/components/reports/charts";

export default async function ReportsPage() {
  const ctx = await requireWorkspaceContext();
  const [stats, breakdowns] = await Promise.all([
    getDashboardStats(ctx.workspace.id),
    getReportsBreakdowns(ctx.workspace.id),
  ]);

  const totalLeads = breakdowns.leadSources.reduce(
    (s, r) => s + r.total,
    0
  );
  const conversionRate =
    totalLeads > 0
      ? Math.round(
          (breakdowns.leadSources.reduce((s, r) => s + r.converted, 0) /
            totalLeads) *
            100
        )
      : 0;
  const lastWeek =
    breakdowns.billabilityTrend[breakdowns.billabilityTrend.length - 1];
  const lastWeekBillability =
    lastWeek && lastWeek.total > 0
      ? Math.round((lastWeek.billable / lastWeek.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Operating signals across CRM, pipeline, and timesheets."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Open pipeline"
          value={formatCurrency(stats.openDealValue)}
          icon={<Briefcase className="h-4 w-4" />}
        />
        <MetricCard
          label="Closed-won"
          value={formatCurrency(stats.wonDealValue)}
          icon={<Target className="h-4 w-4" />}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Lead conversion"
          value={`${conversionRate}%`}
          icon={<Users className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
          hint={`${formatNumber(totalLeads)} leads tracked`}
        />
        <MetricCard
          label="Last-week billability"
          value={`${lastWeekBillability}%`}
          icon={<ListTodo className="h-4 w-4" />}
          iconBg="bg-cyan-50 text-brand-cyan"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Lead source funnel"
            subtitle="Leads → qualified → converted, per source."
          />
          <CardBody>
            <LeadSourceChart data={breakdowns.leadSources} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Pipeline by stage"
            subtitle="How many deals sit in each stage today."
          />
          <CardBody>
            <PipelineFunnelChart data={breakdowns.pipelineByStage} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Billability trend"
          subtitle="Billable vs non-billable hours over the last 12 weeks."
        />
        <CardBody>
          <BillabilityTrendChart data={breakdowns.billabilityTrend} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Saved reports"
          subtitle="Build and store custom reports — next sprint."
        />
        <CardBody>
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="Custom report builder coming soon"
            description="Save filters, group by fields, and export to CSV/PDF."
          />
        </CardBody>
      </Card>
    </div>
  );
}
