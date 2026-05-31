import Link from "next/link";
import { ArrowUpRight, Users, Building2, Briefcase, Target, UserSquare2, Activity } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { MetricCard } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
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

  const quickLinks = [
    { href: "/app/crm/leads", icon: Target, label: "Leads", description: "Capture and qualify new opportunities.", color: "text-brand-blue", bg: "bg-blue-50" },
    { href: "/app/crm/pipeline", icon: Briefcase, label: "Pipeline", description: "Track deals through every stage.", color: "text-brand-violet", bg: "bg-violet-50" },
    { href: "/app/crm/companies", icon: Building2, label: "Companies", description: "Organizations you work with.", color: "text-brand-cyan", bg: "bg-cyan-50" },
    { href: "/app/crm/contacts", icon: Users, label: "Contacts", description: "Every person in your network.", color: "text-emerald-700", bg: "bg-emerald-50" },
    { href: "/app/crm/clients", icon: UserSquare2, label: "Clients", description: "Active accounts and renewals.", color: "text-amber-700", bg: "bg-amber-50" },
    { href: "/app/crm/activities", icon: Activity, label: "Activities", description: "Calls, emails, and follow-ups.", color: "text-brand-muted", bg: "bg-slate-100" },
  ];

  return (
    <DashboardShell
      title="CRM"
      subtitle="Customers, deals, and relationships in one place."
    >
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
          value={formatCurrency(stats.openDealValue)}
          hint={`${formatNumber(stats.openDeals)} open`}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map(({ href, icon: Icon, label, description, color, bg }) => (
          <Link
            key={href}
            href={href}
            className="group card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-elevated"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg} ${color}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-brand-deep">{label}</div>
              <p className="text-sm text-brand-muted">{description}</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-muted opacity-0 transition group-hover:opacity-100" />
          </Link>
        ))}
      </div>

      {pipeline.pipeline ? (
        <Panel
          title={`Pipeline: ${pipeline.pipeline.name}`}
          subtitle={`${pipeline.stages.length} stages · ${pipeline.deals.length} active deals`}
          action={
            <Link href="/app/crm/pipeline" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
              Open board <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {pipeline.stages.slice(0, 4).map((stage) => {
              const stageDeals = pipeline.deals.filter((d) => d.stage_id === stage.id);
              const stageValue = stageDeals.reduce((s, d) => s + Number(d.value ?? 0), 0);
              return (
                <div key={stage.id} className="rounded-lg bg-brand-subtle p-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-brand-muted">{stage.name}</div>
                  <div className="mt-1 text-lg font-semibold text-brand-deep">{stageDeals.length}</div>
                  <div className="text-xs text-brand-muted">{formatCurrency(stageValue)}</div>
                </div>
              );
            })}
          </div>
        </Panel>
      ) : null}
    </DashboardShell>
  );
}
