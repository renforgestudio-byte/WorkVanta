import Link from "next/link";
import {
  Activity as ActivityIcon,
  ArrowUpRight,
  Bell,
  Briefcase,
  CheckSquare,
  Command,
  ListTodo,
  Plus,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { CommandPaletteTrigger } from "@/components/shared/command-palette";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getDashboardStats,
  listActivity,
  getNotificationCounts,
} from "@/lib/services";

export const metadata = { title: "Command Center" };

const QUICK_ACTIONS = [
  { label: "New lead", href: "/app/leads?create=lead", icon: Plus },
  { label: "New task", href: "/app/tasks?create=task", icon: CheckSquare },
  { label: "New deal", href: "/app/pipeline?create=deal", icon: Briefcase },
  { label: "New contact", href: "/app/contacts?create=contact", icon: Users },
];

const JUMP_LINKS = [
  { label: "CRM", href: "/app/crm" },
  { label: "Pipeline", href: "/app/pipeline" },
  { label: "Tasks", href: "/app/tasks" },
  { label: "Calendar", href: "/app/calendar" },
  { label: "Documents", href: "/app/documents" },
  { label: "Reports", href: "/app/reports" },
  { label: "Analytics", href: "/app/analytics" },
  { label: "Integrations", href: "/app/integrations" },
];

export default async function CommandCenterPage() {
  const ctx = await requireWorkspaceContext();
  const [stats, activity, notif] = await Promise.all([
    getDashboardStats(ctx.workspace.id),
    listActivity(ctx.workspace.id, 12),
    getNotificationCounts(ctx.user.id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Command Center"
        subtitle="One console for everything happening in your workspace."
      />

      <div className="rounded-2xl border border-brand-border bg-gradient-to-r from-violet-50 to-blue-50 p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-brand-deep">
          <Command className="h-4 w-4" />
          Jump to anything
        </div>
        <div className="mt-3 max-w-md">
          <CommandPaletteTrigger />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-sm font-medium text-brand-ink hover:border-brand-blue/40"
            >
              <a.icon className="h-3.5 w-3.5 text-brand-blue" />
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Pipeline value"
          value={formatCurrency(stats.openDealValue)}
          icon={<Briefcase className="h-4 w-4" />}
          iconBg="bg-blue-50 text-brand-blue"
          hint={`${stats.openDeals} open deals`}
        />
        <MetricCard
          label="Open tasks"
          value={formatNumber(stats.tasks)}
          icon={<ListTodo className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
          hint={`${stats.tasksOverdue} overdue`}
        />
        <MetricCard
          label="Active leads"
          value={formatNumber(stats.openLeads)}
          icon={<Users className="h-4 w-4" />}
          iconBg="bg-cyan-50 text-brand-cyan"
        />
        <MetricCard
          label="Unread alerts"
          value={formatNumber(notif.unread)}
          icon={<Bell className="h-4 w-4" />}
          iconBg="bg-amber-50 text-amber-700"
          hint={`${notif.total} total`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-brand-deep">
              <ActivityIcon className="h-4 w-4 text-brand-muted" />
              Live activity
            </h3>
            <Link
              href="/app/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-5">
            <ActivityTimeline entries={activity} />
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-sm font-semibold text-brand-deep">
            Jump to module
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {JUMP_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-ink hover:border-brand-blue/40 hover:bg-slate-50"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
