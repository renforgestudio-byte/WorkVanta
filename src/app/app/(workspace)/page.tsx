import {
  Activity,
  ArrowUpRight,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  ListTodo,
  Megaphone,
  Plug2,
  Sparkles,
  Star,
  Target,
  UserRound,
  Users,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DashboardBrandPreview } from "@/components/dashboard/brand-preview";
import { DashboardClientProfileCard } from "@/components/dashboard/client-profile-card";
import { DashboardGettingStarted } from "@/components/dashboard/getting-started";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricGrid } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { ProgressRow } from "@/components/ui/progress-row";
import { ScoreRing } from "@/components/ui/score-ring";
import { ActionItem } from "@/components/ui/action-item";
import { ScheduleRow } from "@/components/ui/schedule-row";
import { IntegrationRow } from "@/components/ui/integration-row";
import { PipelineFunnelChart } from "@/components/ui/charts/pipeline-funnel";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { getDashboardStats } from "@/lib/services";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export default async function DashboardPage() {
  const ctx = await requireWorkspaceContext();
  const stats = await getDashboardStats(ctx.workspace.id);

  const displayName = ctx.user.fullName ?? ctx.user.email.split("@")[0];
  const firstName = displayName.split(/\s+/)[0] ?? "there";
  const openTasks = Math.max(stats.tasks - stats.tasksCompleted, 0);
  const conversionPct =
    stats.openLeads + stats.openDeals > 0
      ? Math.round(
          (stats.openDeals / (stats.openLeads + stats.openDeals)) * 100
        )
      : 0;
  const actionCount =
    stats.openLeads +
    stats.tasksOverdue +
    (stats.brandReadiness < 100 ? 1 : 0) +
    (stats.sopCompletion < 100 ? 1 : 0);
  const completedBrandItems = stats.brandReadinessItems.filter(
    (item) => item.complete
  ).length;
  const performanceScore = Math.round(
    (conversionPct + stats.sopCompletion + stats.brandReadiness) / 3
  );
  const isEmptyWorkspace =
    stats.contacts === 0 &&
    stats.openDeals === 0 &&
    stats.openLeads === 0 &&
    stats.tasks === 0 &&
    stats.recentActivity.length === 0;

  const metricCards = [
    {
      label: "Active Leads",
      value: formatNumber(stats.openLeads),
      hint: "vs last 7 days",
      tooltip: "Open leads currently in your pipeline",
      delta: stats.deltas.leads !== null ? { value: stats.deltas.leads } : null,
      icon: <Users className="h-5 w-5" />,
      iconBg: "bg-blue-100 text-blue-600",
      sparklineColor: "#2563EB",
      href: "/app/crm/leads",
      points: [stats.contacts, stats.openLeads, stats.openDeals, stats.clients],
      progress: undefined as number | undefined,
    },
    {
      label: "Open Tasks",
      value: formatNumber(openTasks),
      hint: `${formatNumber(stats.tasksOverdue)} overdue`,
      tooltip: "Tasks not yet completed",
      delta: stats.deltas.tasks !== null ? { value: stats.deltas.tasks } : null,
      icon: <ListTodo className="h-5 w-5" />,
      iconBg: "bg-violet-100 text-violet-600",
      sparklineColor: "#7C3AED",
      href: "/app/tasks",
      points: [stats.tasksCompleted, openTasks, stats.tasksOverdue, stats.tasks],
      progress: undefined,
    },
    {
      label: "SOP Progress",
      value: `${stats.sopCompletion}%`,
      hint: `${formatNumber(stats.sopProgress.length)} active workflows`,
      tooltip: "Average completion across tracked SOPs",
      delta: null,
      icon: <BookOpenCheck className="h-5 w-5" />,
      iconBg: "bg-teal-100 text-teal-600",
      sparklineColor: "#0F9F9A",
      href: "/app/sops",
      points: undefined,
      progress: stats.sopCompletion,
    },
    {
      label: "Brand Score",
      value: formatNumber(stats.brandReadiness),
      hint: `${completedBrandItems}/${stats.brandReadinessItems.length} items done`,
      tooltip: "Workspace brand identity completeness",
      delta: null,
      icon: <Star className="h-5 w-5" />,
      iconBg: "bg-amber-100 text-amber-600",
      sparklineColor: "#D97706",
      href: "/app/brand-assets",
      points: undefined,
      progress: stats.brandReadiness,
    },
    {
      label: "Campaign Value",
      value:
        stats.campaignValue > 0
          ? formatCurrency(stats.campaignValue)
          : formatNumber(stats.activeCampaigns || stats.campaigns),
      hint:
        stats.campaignValue > 0
          ? `${formatNumber(stats.activeCampaigns)} active`
          : `${formatNumber(stats.campaigns)} campaigns`,
      tooltip: "Total estimated value of active campaigns",
      delta:
        stats.deltas.campaigns !== null
          ? { value: stats.deltas.campaigns }
          : null,
      icon: <Megaphone className="h-5 w-5" />,
      iconBg: "bg-indigo-100 text-indigo-600",
      sparklineColor: "#4F46E5",
      href: "/app/campaigns",
      points: [
        stats.activeCampaigns,
        stats.campaigns,
        stats.openLeads,
        stats.openDeals,
      ],
      progress: undefined,
    },
  ];

  const actions = [
    {
      title:
        stats.openLeads > 0
          ? `Follow up with ${formatNumber(stats.openLeads)} leads`
          : "Capture new leads",
      detail:
        stats.openLeads > 0
          ? "Leads haven't been contacted in 7+ days"
          : "No active leads waiting; keep intake warm",
      href: "/app/crm/leads",
      icon: <Target className="h-4 w-4" />,
      iconBg: "bg-blue-50 text-blue-600",
    },
    {
      title:
        stats.tasksOverdue > 0
          ? `Complete ${formatNumber(stats.tasksOverdue)} overdue tasks`
          : "Plan today's task queue",
      detail:
        stats.tasksOverdue > 0
          ? "Tasks are past due"
          : `${formatNumber(openTasks)} open tasks ready for prioritization`,
      href: "/app/tasks",
      icon: <ListTodo className="h-4 w-4" />,
      iconBg: "bg-violet-50 text-violet-600",
    },
    {
      title:
        stats.brandReadiness < 100
          ? "Improve brand setup"
          : "Review brand assets",
      detail:
        stats.brandReadiness < 100
          ? "Add logo, colors & brand assets"
          : "Brand basics complete; keep assets fresh",
      href: "/app/brand-assets",
      icon: <Sparkles className="h-4 w-4" />,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title:
        stats.sopCompletion < 100
          ? `Review ${stats.sopProgress.length} SOPs`
          : "Keep SOPs current",
      detail:
        stats.sopCompletion < 100
          ? "Not updated in 30+ days"
          : "Tracked SOP runs complete; review stale processes",
      href: "/app/sops",
      icon: <ClipboardList className="h-4 w-4" />,
      iconBg: "bg-teal-50 text-teal-600",
    },
  ];

  return (
    <DashboardShell
      title={`Welcome back, ${firstName}`}
      subtitle="Here's what's happening in your workspace this week."
      meta={
        <>
          <span className="pill bg-brand-surface text-brand-muted ring-1 ring-brand-border">
            {ctx.workspace.name}
          </span>
          <span className="pill bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-3 w-3" />
            Live data
          </span>
          {actionCount > 0 && (
            <span className="pill bg-blue-50 text-brand-blue">
              {formatNumber(actionCount)} next actions
            </span>
          )}
        </>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm font-medium text-brand-ink shadow-sm sm:flex">
            <Avatar name={displayName} src={ctx.user.avatarUrl} size="xs" />
            <span className="max-w-[140px] truncate">{displayName}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] capitalize text-brand-muted">
              {ctx.role}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm font-medium text-brand-ink shadow-sm">
            <CalendarDays className="h-4 w-4 text-brand-muted" />
            {formatWeekRange(new Date())}
          </div>
        </div>
      }
    >
      {isEmptyWorkspace ? (
        <DashboardGettingStarted workspaceName={ctx.workspace.name} />
      ) : (
        <div className="space-y-5">
          {/* ── KPI Metric Tiles ── */}
          <MetricGrid cols={5} metrics={metricCards.map((m) => ({
            label: m.label,
            value: m.value,
            hint: m.hint,
            tooltip: m.tooltip,
            delta: m.delta,
            icon: m.icon,
            iconBg: m.iconBg,
            sparklinePoints: m.points,
            sparklineColor: m.sparklineColor,
            href: m.href,
            progress: m.progress,
          }))} />

          {/* ── Pipeline + Actions + SOP ── */}
          <section className="grid gap-5 xl:grid-cols-3">
            <Panel
              title="Pipeline Health"
              subtitle="Weighted Pipeline Value"
              action={
                <span className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-brand-surface px-2.5 py-1.5 text-xs font-medium text-brand-ink shadow-sm">
                  This Month
                  <ChevronRight className="h-3.5 w-3.5 rotate-90 text-brand-muted" />
                </span>
              }
              footer={
                <Link
                  href="/app/crm/pipeline"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"
                >
                  View Pipeline <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {/* Value + trend */}
              <div className="mb-4">
                <div className="flex items-end gap-3">
                  <div className="text-2xl font-bold tracking-tight text-brand-deep">
                    {formatCurrency(stats.openDealValue)}
                  </div>
                  {stats.openDeals > 0 && (
                    <span className="mb-0.5 inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
                      ↑ {formatNumber(stats.openDeals)} open opportunities
                    </span>
                  )}
                </div>
              </div>

              {/* Proper trapezoid funnel with tooltip */}
              <PipelineFunnelChart
                stages={stats.pipelineByStage.map((stage) => ({
                  ...stage,
                  valueLabel: formatCurrency(stage.value),
                  dealCountLabel: formatNumber(stage.dealCount),
                }))}
                total={stats.openDealValue}
                totalLabel={formatCurrency(stats.openDealValue)}
              />
            </Panel>

            <Panel
              title="Next Best Actions"
              subtitle="Prioritized from live workspace data"
              action={
                <Link
                  href="/app/tasks"
                  className="text-xs font-semibold text-brand-blue"
                >
                  View All
                </Link>
              }
            >
              <div className="divide-y divide-brand-border">
                {actions.map((action) => (
                  <ActionItem key={action.title} {...action} />
                ))}
              </div>
            </Panel>

            <Panel
              title="SOP Progress"
              subtitle="Active process completion"
              action={
                <Link
                  href="/app/sops"
                  className="text-xs font-semibold text-brand-blue"
                >
                  View All
                </Link>
              }
            >
              {stats.sopProgress.length === 0 ? (
                <EmptyState
                  icon={<BookOpenCheck className="h-5 w-5" />}
                  title="No SOP runs yet"
                  description="Started SOP instances will appear here with step progress."
                  className="border-0 bg-brand-subtle py-9"
                />
              ) : (
                <div className="space-y-4">
                  {stats.sopProgress.slice(0, 6).map((sop) => (
                    <ProgressRow
                      key={sop.id}
                      label={sop.title}
                      detail={sop.category}
                      value={sop.progress}
                    />
                  ))}
                </div>
              )}
            </Panel>
          </section>

          {/* ── Activity + Integrations + Client + Schedule ── */}
          <section className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-4">
            {/* Team Activity */}
            <Panel
              title="Team Activity"
              subtitle="Recent workspace events"
              action={
                <Link
                  href="/app/activity"
                  className="text-xs font-semibold text-brand-blue"
                >
                  View All
                </Link>
              }
            >
              {stats.recentActivity.length === 0 ? (
                <EmptyState
                  icon={<Activity className="h-5 w-5" />}
                  title="No activity yet"
                  description="Activity from contacts, deals, and tasks will appear here."
                  className="border-0 bg-brand-subtle py-9"
                />
              ) : (
                <div className="divide-y divide-brand-border/60">
                  {stats.recentActivity.slice(0, 5).map((row) => {
                    const actor = pickRelation(
                      row.profiles as Relation<Profile> | undefined
                    );
                    const actorName =
                      actor?.full_name ?? actor?.email ?? "Workspace user";
                    return (
                      <div
                        key={row.id as string}
                        className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <Avatar
                          name={actorName}
                          src={actor?.avatar_url ?? null}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-brand-deep">
                              {actorName}
                            </span>
                            <span className="shrink-0 text-[11px] text-brand-muted">
                              {formatRelativeTime(row.created_at as string)}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-brand-muted">
                            <span className="capitalize">
                              {String(row.action).replace(/_/g, " ")}
                            </span>
                            {" · "}
                            <span className="capitalize">
                              {String(row.entity_type).replace(/_/g, " ")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>

            {/* Integrations */}
            <Panel
              title="Integrations Status"
              subtitle={`${stats.connectedIntegrations}/${stats.totalIntegrations} connected`}
              action={
                <Link
                  href="/app/integrations"
                  className="text-xs font-semibold text-brand-blue"
                >
                  Manage
                </Link>
              }
            >
              {stats.integrationsHealth.length === 0 ? (
                <EmptyState
                  icon={<Plug2 className="h-5 w-5" />}
                  title="No integrations"
                  description="Connect apps to sync account and campaign data."
                  className="border-0 bg-brand-subtle py-9"
                />
              ) : (
                <div className="divide-y divide-brand-border/60">
                  {stats.integrationsHealth.slice(0, 5).map((integration) => (
                    <IntegrationRow
                      key={integration.id}
                      integration={integration}
                    />
                  ))}
                </div>
              )}
            </Panel>

            {/* Client Profile */}
            <Panel
              title="Client Profile"
              subtitle="Highest-value active account"
              action={
                <Link
                  href="/app/crm/clients"
                  className="text-xs font-semibold text-brand-blue"
                >
                  All Clients
                </Link>
              }
            >
              {stats.featuredClient ? (
                <DashboardClientProfileCard client={stats.featuredClient} />
              ) : (
                <EmptyState
                  icon={<UserRound className="h-5 w-5" />}
                  title="No client profile yet"
                  description="Add clients to see account health, renewal, and contact context."
                  className="border-0 bg-brand-subtle py-9"
                />
              )}
            </Panel>

            {/* Today's Schedule */}
            <Panel
              title="Today's Schedule"
              subtitle="Tasks and upcoming meetings"
              action={
                <Link
                  href="/app/calendar"
                  className="text-xs font-semibold text-brand-blue"
                >
                  View Calendar
                </Link>
              }
            >
              {stats.upcomingDeadlines.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-5 w-5" />}
                  title="No upcoming work"
                  description="Meetings and due tasks will appear here."
                  className="border-0 bg-brand-subtle py-9"
                />
              ) : (
                <div className="divide-y divide-brand-border/60">
                  {stats.upcomingDeadlines.slice(0, 5).map((item) => (
                    <ScheduleRow key={`${item.type}-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </Panel>
          </section>

          {/* ── Workspace Performance + Brand Studio ── */}
          <section className="grid gap-5 xl:grid-cols-2">
            <Panel
              title="Workspace Performance"
              subtitle="This month · Live score"
              action={
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live
                </span>
              }
            >
              <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                <div className="flex items-center justify-center">
                  <ScoreRing value={performanceScore} />
                </div>
                <div className="space-y-4">
                  <ProgressRow
                    label="Lead conversion"
                    detail="Leads moving into deals"
                    value={conversionPct}
                    color="#2563EB"
                  />
                  <ProgressRow
                    label="SOP completion"
                    detail="Tracked process runs"
                    value={stats.sopCompletion}
                    color="#0F9F9A"
                  />
                  <ProgressRow
                    label="Brand readiness"
                    detail="Profile, logo, colors, type, voice"
                    value={stats.brandReadiness}
                    color="#D97706"
                  />
                </div>
              </div>
            </Panel>

            <Panel
              title="Brand Studio Preview"
              subtitle="Current workspace identity & brand consistency"
              action={
                <Link
                  href="/app/brand-assets"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue"
                >
                  Open Studio <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <DashboardBrandPreview
                brandName={stats.brand?.brand_name ?? ctx.workspace.name}
                tagline={stats.brand?.tagline ?? "Business command center"}
                logoUrl={ctx.workspace.logo_url}
                color={stats.brand?.primary_color ?? ctx.workspace.brand_color}
                readiness={stats.brandReadiness}
              />
            </Panel>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

/* ── Utility types & helpers ── */

type Relation<T> = T | T[] | null | undefined;
type Profile = {
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

function pickRelation<T>(value: Relation<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}


function formatRelativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const m = 60 * 1000,
    h = 60 * m,
    d = 24 * h;
  if (diff < m) return "just now";
  if (diff < h) return `${Math.max(1, Math.round(diff / m))}m ago`;
  if (diff < d) return `${Math.round(diff / h)}h ago`;
  return `${Math.round(diff / d)}d ago`;
}

function formatWeekRange(anchor: Date) {
  const start = new Date(anchor);
  const end = new Date(anchor);
  end.setDate(end.getDate() + 6);
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}, ${end.getFullYear()}`;
}
