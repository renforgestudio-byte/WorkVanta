import Link from "next/link";
import { Briefcase } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPipelineWithDeals } from "@/lib/services";
import { DealDrawer } from "@/components/create/deal-drawer";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";

interface Deal {
  id: string;
  title: string;
  value: number | null;
  currency: string | null;
  status: string;
  stage_id: string | null;
  expected_close_date: string | null;
}
interface Stage {
  id: string;
  name: string;
  position: number;
  win_probability: number | null;
  color: string | null;
}

export default async function PipelinePage() {
  const ctx = await requireWorkspaceContext();
  const { pipeline, stages, deals } = await listPipelineWithDeals(
    ctx.workspace.id
  );

  if (!pipeline) {
    return (
      <div className="space-y-6">
        <PageHeader title="Pipeline" subtitle="No pipeline configured yet." />
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No pipeline yet"
          description="Onboarding creates one automatically. Re-run onboarding or create a pipeline."
          action={
            <Link href="/app/onboarding" className="btn-primary">
              Re-run onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const typedStages = stages as Stage[];
  const typedDeals = deals as Deal[];

  const totals = {
    count: typedDeals.length,
    value: typedDeals.reduce((s, d) => s + Number(d.value ?? 0), 0),
    won: typedDeals.filter((d) => d.status === "won").length,
    avgDeal:
      typedDeals.length > 0
        ? typedDeals.reduce((s, d) => s + Number(d.value ?? 0), 0) /
          typedDeals.length
        : 0,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipeline Dashboard"
        subtitle="Track deals, identify opportunities, and forecast revenue."
        actions={
          <Link
            href="/app/pipeline?create=deal"
            className="btn-primary h-9 px-4 text-sm"
          >
            Add Deal
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Pipeline Deals" value={formatNumber(totals.count)} />
        <MetricCard
          label="Pipeline Value"
          value={formatCurrency(totals.value)}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Won This Period"
          value={formatNumber(totals.won)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Average Deal"
          value={formatCurrency(totals.avgDeal)}
          iconBg="bg-cyan-50 text-brand-cyan"
        />
      </div>

      <PipelineBoard stages={typedStages} deals={typedDeals} />

      <DealDrawer />
    </div>
  );
}
