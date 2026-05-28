import Link from "next/link";
import { Users, Building2, Briefcase, Target } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getDashboardStats, listLeads, listPipelineWithDeals, listCompanies } from "@/lib/services";

export default async function CRMPage() {
  const ctx = await requireWorkspaceContext();
  const [stats, leads, pipeline, companies] = await Promise.all([
    getDashboardStats(ctx.workspace.id),
    listLeads(ctx.workspace.id),
    listPipelineWithDeals(ctx.workspace.id),
    listCompanies(ctx.workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM"
        subtitle="Customers, deals, and relationships in one place."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Contacts"
          value={formatNumber(stats.contacts)}
          icon={<Users className="h-4 w-4" />}
        />
        <MetricCard
          label="Companies"
          value={formatNumber(companies.length)}
          icon={<Building2 className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Open Deals"
          value={`${stats.openDeals} · ${formatCurrency(stats.openDealValue)}`}
          icon={<Briefcase className="h-4 w-4" />}
          iconBg="bg-cyan-50 text-brand-cyan"
        />
        <MetricCard
          label="Active Leads"
          value={formatNumber(leads.length)}
          icon={<Target className="h-4 w-4" />}
          iconBg="bg-emerald-50 text-emerald-700"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/app/leads" className="card p-5 transition hover:bg-slate-50">
          <Target className="mb-3 h-5 w-5 text-brand-blue" />
          <div className="font-semibold text-brand-deep">Leads</div>
          <p className="text-sm text-brand-muted">Capture and qualify new opportunities.</p>
        </Link>
        <Link href="/app/pipeline" className="card p-5 transition hover:bg-slate-50">
          <Briefcase className="mb-3 h-5 w-5 text-brand-violet" />
          <div className="font-semibold text-brand-deep">Pipeline</div>
          <p className="text-sm text-brand-muted">Track deals through every stage.</p>
        </Link>
        <Link href="/app/companies" className="card p-5 transition hover:bg-slate-50">
          <Building2 className="mb-3 h-5 w-5 text-brand-cyan" />
          <div className="font-semibold text-brand-deep">Companies</div>
          <p className="text-sm text-brand-muted">Organizations you work with.</p>
        </Link>
        <Link href="/app/clients" className="card p-5 transition hover:bg-slate-50">
          <Users className="mb-3 h-5 w-5 text-emerald-700" />
          <div className="font-semibold text-brand-deep">Clients</div>
          <p className="text-sm text-brand-muted">Active accounts and renewals.</p>
        </Link>
      </div>

      {pipeline.pipeline ? (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-brand-deep">
            Default pipeline: {pipeline.pipeline.name}
          </h3>
          <p className="mt-1 text-xs text-brand-muted">
            {pipeline.stages.length} stages · {pipeline.deals.length} deals
          </p>
          <Link
            href="/app/pipeline"
            className="mt-3 inline-block text-sm font-medium text-brand-blue"
          >
            Open pipeline →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
