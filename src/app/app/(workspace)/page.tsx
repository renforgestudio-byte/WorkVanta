import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ListTodo,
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back to ${ctx.workspace.name}. Here's what's happening today.`}
        actions={
          <Link href="/app/tasks?create=task" className="btn-primary h-9 px-4 text-sm">
            Quick Create
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Pipeline Value"
          value={formatCurrency(stats.openDealValue)}
          icon={<Briefcase className="h-4 w-4" />}
          iconBg="bg-blue-50 text-brand-blue"
          hint={`${stats.openDeals} open deals`}
        />
        <MetricCard
          label="Tasks"
          value={formatNumber(stats.tasks)}
          icon={<ListTodo className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
          hint={`${stats.tasksOverdue} overdue`}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
            <h3 className="text-base font-semibold text-brand-deep">
              Recent activity
            </h3>
            <Link
              href="/app/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue"
            >
              View reports <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-5">
            {stats.recentActivity.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No activity yet"
                description="Activity from contacts, deals, and tasks will appear here."
              />
            ) : (
              <ul className="divide-y divide-brand-border">
                {stats.recentActivity.map((row) => (
                  <li
                    key={row.id as string}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <span className="font-medium text-brand-deep">
                        {row.action}
                      </span>{" "}
                      <span className="text-brand-muted">
                        on {row.entity_type}
                      </span>
                    </div>
                    <span className="text-xs text-brand-muted">
                      {new Date(row.created_at as string).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <InsightPanel title="Pipeline at a glance">
          <BreakdownRow
            label="Open value"
            value={formatCurrency(stats.openDealValue)}
            swatch="#2563EB"
            percent={
              stats.openDealValue + stats.wonDealValue > 0
                ? (stats.openDealValue /
                    (stats.openDealValue + stats.wonDealValue)) *
                  100
                : 0
            }
          />
          <BreakdownRow
            label="Won value"
            value={formatCurrency(stats.wonDealValue)}
            swatch="#16A34A"
            percent={
              stats.openDealValue + stats.wonDealValue > 0
                ? (stats.wonDealValue /
                    (stats.openDealValue + stats.wonDealValue)) *
                  100
                : 0
            }
          />
          <BreakdownRow
            label="Active leads"
            value={formatNumber(stats.openLeads)}
            swatch="#5B2BFF"
          />
          <Link
            href="/app/pipeline"
            className="block text-sm font-medium text-brand-blue"
          >
            Open pipeline →
          </Link>
        </InsightPanel>
      </div>
    </div>
  );
}
