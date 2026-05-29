import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  ListTodo,
  Plus,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getDashboardStats } from "@/lib/services";

export default async function DashboardPage() {
  const ctx = await requireWorkspaceContext();
  const stats = await getDashboardStats(ctx.workspace.id);

  const conversionPct =
    stats.openLeads + stats.openDeals > 0
      ? Math.round((stats.openDeals / (stats.openLeads + stats.openDeals)) * 100)
      : 0;
  const taskCompletionPct =
    stats.tasks > 0 ? Math.round((stats.tasksCompleted / stats.tasks) * 100) : 0;
  const pipelineTotal = stats.openDealValue + stats.wonDealValue;
  const workspaceIndustry = ctx.workspace.industry.replace(/_/g, " ");
  const activityFormatter = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace dashboard"
        title={ctx.workspace.name}
        subtitle="A live operating view of your pipeline, tasks, contacts, and workspace activity."
        meta={
          <>
            <span className="pill bg-white text-brand-muted ring-1 ring-brand-border">
              {workspaceIndustry}
            </span>
            <span className="pill bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Live data
            </span>
          </>
        }
        actions={
          <>
            <Link href="/app/reports" className="btn-secondary h-9 px-3 text-sm">
              <BarChart3 className="h-4 w-4" />
              Reports
            </Link>
            <Link
              href="/app/quick-create"
              className="btn-primary h-9 px-3 text-sm"
            >
              <Plus className="h-4 w-4" />
              Quick Create
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Pipeline Value"
          value={formatCurrency(stats.openDealValue)}
          icon={<CircleDollarSign className="h-4 w-4" />}
          iconBg="bg-blue-50 text-brand-blue"
          hint={`${stats.openDeals} open deals`}
        />
        <MetricCard
          label="Tasks"
          value={formatNumber(stats.tasks)}
          icon={<ListTodo className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
          hint={`${stats.tasksOverdue} overdue · ${taskCompletionPct}% complete`}
        />
        <MetricCard
          label="Contacts"
          value={formatNumber(stats.contacts)}
          icon={<Users className="h-4 w-4" />}
          iconBg="bg-cyan-50 text-brand-cyan"
        />
        <MetricCard
          label="Conversion"
          value={`${conversionPct}%`}
          icon={<Target className="h-4 w-4" />}
          iconBg="bg-emerald-50 text-emerald-700"
          hint={`${stats.openLeads} active leads`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-brand-border bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-brand-deep">
                Recent activity
              </h2>
              <p className="text-sm text-brand-muted">
                Workspace events from real records as they happen.
              </p>
            </div>
            <Link
              href="/app/activity"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="p-5">
            {stats.recentActivity.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No activity yet"
                description="Activity from contacts, deals, and tasks will appear here."
                className="border-0 bg-slate-50 py-12"
              />
            ) : (
              <ul className="divide-y divide-brand-border">
                {stats.recentActivity.map((row) => (
                  <li
                    key={row.id as string}
                    className="grid gap-3 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-brand-blue ring-1 ring-brand-border">
                        <Activity className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-brand-deep">
                          {row.action}
                        </div>
                        <div className="truncate text-brand-muted">
                          {row.entity_type}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-brand-muted sm:text-right">
                      {activityFormatter.format(
                        new Date(row.created_at as string)
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <InsightPanel title="Pipeline at a glance">
            <BreakdownRow
              label="Open value"
              value={formatCurrency(stats.openDealValue)}
              swatch="#2563EB"
              percent={
                pipelineTotal > 0 ? (stats.openDealValue / pipelineTotal) * 100 : 0
              }
            />
            <BreakdownRow
              label="Won value"
              value={formatCurrency(stats.wonDealValue)}
              swatch="#16A34A"
              percent={
                pipelineTotal > 0 ? (stats.wonDealValue / pipelineTotal) * 100 : 0
              }
            />
            <BreakdownRow
              label="Active leads"
              value={formatNumber(stats.openLeads)}
              swatch="#5B2BFF"
            />
            <Link
              href="/app/crm/pipeline"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue"
            >
              Open pipeline <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </InsightPanel>

          <div className="card overflow-hidden">
            <div className="border-b border-brand-border bg-slate-50/70 px-4 py-3">
              <h2 className="text-sm font-semibold text-brand-deep">
                Focus queue
              </h2>
            </div>
            <div className="divide-y divide-brand-border">
              <FocusRow
                label="Overdue tasks"
                value={formatNumber(stats.tasksOverdue)}
                href="/app/tasks"
              />
              <FocusRow
                label="Active leads"
                value={formatNumber(stats.openLeads)}
                href="/app/crm/leads"
              />
              <FocusRow
                label="Open deals"
                value={formatNumber(stats.openDeals)}
                href="/app/crm/pipeline"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FocusRow({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-slate-50"
    >
      <span className="text-brand-muted">{label}</span>
      <span className="inline-flex items-center gap-2 font-semibold text-brand-deep">
        {value}
        <ArrowUpRight className="h-3.5 w-3.5 text-brand-blue" />
      </span>
    </Link>
  );
}
