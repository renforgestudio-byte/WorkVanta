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
  TrendingDown,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DashboardGettingStarted } from "@/components/dashboard/getting-started";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { ProgressRow } from "@/components/ui/progress-row";
import { Sparkline } from "@/components/ui/sparkline";
import { formatCurrency, formatNumber, initialsFrom } from "@/lib/utils";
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
      ? Math.round((stats.openDeals / (stats.openLeads + stats.openDeals)) * 100)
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
      hint: `${formatCurrency(stats.leadValue)} estimated value`,
      delta: stats.deltas.leads,
      icon: <Users className="h-5 w-5" />,
      color: "#2563EB",
      href: "/app/crm/leads",
      points: [stats.contacts, stats.openLeads, stats.openDeals, stats.clients],
    },
    {
      label: "Open Tasks",
      value: formatNumber(openTasks),
      hint: `${formatNumber(stats.tasksOverdue)} overdue`,
      delta: stats.deltas.tasks,
      icon: <ListTodo className="h-5 w-5" />,
      color: "#7C3AED",
      href: "/app/tasks",
      points: [stats.tasksCompleted, openTasks, stats.tasksOverdue, stats.tasks],
    },
    {
      label: "SOP Progress",
      value: `${stats.sopCompletion}%`,
      hint: `${formatNumber(stats.sopProgress.length)} active workflows`,
      delta: null,
      icon: <BookOpenCheck className="h-5 w-5" />,
      color: "#0F9F9A",
      href: "/app/sops",
      points: stats.sopProgress.map((row) => row.progress),
    },
    {
      label: "Brand Score",
      value: formatNumber(stats.brandReadiness),
      hint: `${completedBrandItems}/${stats.brandReadinessItems.length} setup items`,
      delta: null,
      icon: <Star className="h-5 w-5" />,
      color: "#F59E0B",
      href: "/app/brand-assets",
      points: stats.brandReadinessItems.map((item) => (item.complete ? 100 : 20)),
    },
    {
      label: "Campaign Performance",
      value:
        stats.campaignValue > 0
          ? formatCurrency(stats.campaignValue)
          : formatNumber(stats.activeCampaigns || stats.campaigns),
      hint:
        stats.campaignValue > 0
          ? `${formatNumber(stats.activeCampaigns)} active campaigns`
          : `${formatNumber(stats.campaigns)} campaigns tracked`,
      delta: stats.deltas.campaigns,
      icon: <Megaphone className="h-5 w-5" />,
      color: "#2563EB",
      href: "/app/campaigns",
      points: [stats.activeCampaigns, stats.campaigns, stats.openLeads, stats.openDeals],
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
          ? `${formatCurrency(stats.leadValue)} estimated lead value needs motion`
          : "No active leads are waiting, keep the intake path warm",
      href: "/app/crm/leads",
      icon: <Target className="h-4 w-4" />,
      color: "bg-blue-50 text-brand-blue",
    },
    {
      title:
        stats.tasksOverdue > 0
          ? `Complete ${formatNumber(stats.tasksOverdue)} overdue tasks`
          : "Plan today's task queue",
      detail:
        stats.tasksOverdue > 0
          ? "Past-due execution work is blocking follow-through"
          : `${formatNumber(openTasks)} open tasks are ready for prioritization`,
      href: "/app/tasks",
      icon: <ListTodo className="h-4 w-4" />,
      color: "bg-violet-50 text-brand-violet",
    },
    {
      title:
        stats.brandReadiness < 100 ? "Improve brand setup" : "Review brand assets",
      detail:
        stats.brandReadiness < 100
          ? `${stats.brandReadiness}% brand readiness across logo, colors, type, and voice`
          : "Brand basics are complete; keep assets fresh for campaigns",
      href: "/app/brand-assets",
      icon: <Sparkles className="h-4 w-4" />,
      color: "bg-teal-50 text-teal-700",
    },
    {
      title:
        stats.sopCompletion < 100 ? "Review SOP completion" : "Keep SOPs current",
      detail:
        stats.sopCompletion < 100
          ? `${stats.sopCompletion}% of tracked SOP instances are complete`
          : "Tracked SOP runs are complete; review stale processes next",
      href: "/app/sops",
      icon: <ClipboardList className="h-4 w-4" />,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <DashboardShell
      title={`Welcome back, ${firstName}`}
      subtitle="Here's what's happening in your workspace this week."
      meta={
        <>
          <span className="pill bg-white text-brand-muted ring-1 ring-brand-border">
            {ctx.workspace.name}
          </span>
          <span className="pill bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-3 w-3" />
            Live data
          </span>
          <span className="pill bg-blue-50 text-brand-blue">
            {formatNumber(actionCount)} next actions
          </span>
        </>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-brand-border bg-white px-3 py-2 text-sm font-medium text-brand-ink shadow-sm sm:flex">
            <Avatar name={displayName} src={ctx.user.avatarUrl} size="xs" />
            <span className="max-w-[140px] truncate">{displayName}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] capitalize text-brand-muted">
              {ctx.role}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-white px-3 py-2 text-sm font-medium text-brand-ink shadow-sm">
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
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {metricCards.map((metric) => (
              <MetricTile key={metric.label} {...metric} />
            ))}
          </section>

          <section className="grid gap-5 xl:grid-cols-2 2xl:grid-cols-[1.05fr_1.05fr_1fr]">
            <Panel
              title="Pipeline Health"
              subtitle="Weighted pipeline value"
              action={
                <Link
                  href="/app/crm/pipeline"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue"
                >
                  View Pipeline <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="text-3xl font-semibold tracking-tight text-brand-deep">
                    {formatCurrency(stats.openDealValue)}
                  </div>
                  <div className="mt-1 text-xs font-medium text-emerald-700">
                    {formatNumber(stats.openDeals)} open opportunities
                  </div>
                </div>
                <div className="rounded-lg bg-blue-50 px-3 py-2 text-right text-xs text-brand-blue">
                  <div className="font-semibold">{conversionPct}%</div>
                  <div>lead to deal</div>
                </div>
              </div>
              <PipelineFunnel stages={stats.pipelineByStage} total={stats.openDealValue} />
            </Panel>

            <Panel
              title="Next Best Actions"
              subtitle="Prioritized from lead, task, brand, and SOP data"
              action={
                <Link href="/app/tasks" className="text-xs font-semibold text-brand-blue">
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
                <Link href="/app/sops" className="text-xs font-semibold text-brand-blue">
                  View All
                </Link>
              }
            >
              {stats.sopProgress.length === 0 ? (
                <EmptyState
                  icon={<BookOpenCheck className="h-5 w-5" />}
                  title="No SOP runs yet"
                  description="Started SOP instances will appear here with step progress."
                  className="border-0 bg-slate-50 py-9"
                />
              ) : (
                <div className="space-y-4">
                  {stats.sopProgress.map((sop) => (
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

          <section className="grid gap-5 xl:grid-cols-2 2xl:grid-cols-[1.08fr_0.92fr_1fr_0.92fr]">
            <Panel
              title="Team Activity"
              subtitle="Recent workspace events"
              action={
                <Link href="/app/activity" className="text-xs font-semibold text-brand-blue">
                  View All
                </Link>
              }
            >
              {stats.recentActivity.length === 0 ? (
                <EmptyState
                  icon={<Activity className="h-5 w-5" />}
                  title="No activity yet"
                  description="Activity from contacts, deals, and tasks will appear here."
                  className="border-0 bg-slate-50 py-9"
                />
              ) : (
                <div className="space-y-3">
                  {stats.recentActivity.slice(0, 5).map((row) => {
                    const actor = pickRelation(
                      row.profiles as Relation<Profile> | undefined
                    );
                    const actorName =
                      actor?.full_name ?? actor?.email ?? "Workspace user";
                    return (
                      <div key={row.id as string} className="flex items-center gap-3">
                        <Avatar
                          name={actorName}
                          src={actor?.avatar_url ?? null}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-brand-deep">
                            {actorName}
                          </div>
                          <div className="truncate text-xs text-brand-muted">
                            {row.action as string} · {row.entity_type as string}
                          </div>
                        </div>
                        <div className="text-xs text-brand-muted">
                          {formatRelativeTime(row.created_at as string)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>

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
                  className="border-0 bg-slate-50 py-9"
                />
              ) : (
                <div className="space-y-3">
                  {stats.integrationsHealth.slice(0, 5).map((integration) => (
                    <IntegrationRow key={integration.id} integration={integration} />
                  ))}
                </div>
              )}
            </Panel>

            <Panel
              title="Client Profile"
              subtitle="Highest-value active account"
              action={
                <Link href="/app/crm/clients" className="text-xs font-semibold text-brand-blue">
                  Clients
                </Link>
              }
            >
              {stats.featuredClient ? (
                <ClientProfileCard client={stats.featuredClient} />
              ) : (
                <EmptyState
                  icon={<UserRound className="h-5 w-5" />}
                  title="No client profile yet"
                  description="Add clients to see account health, renewal, and contact context."
                  className="border-0 bg-slate-50 py-9"
                />
              )}
            </Panel>

            <Panel
              title="Today's Schedule"
              subtitle="Tasks and meetings"
              action={
                <Link href="/app/calendar" className="text-xs font-semibold text-brand-blue">
                  Calendar
                </Link>
              }
            >
              {stats.upcomingDeadlines.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="No upcoming work"
                  description="Meetings and due tasks will appear here."
                  className="border-0 bg-slate-50 py-9"
                />
              ) : (
                <div className="space-y-3">
                  {stats.upcomingDeadlines.slice(0, 5).map((item) => (
                    <ScheduleRow key={`${item.type}-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </Panel>
          </section>

          <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
            <Panel
              title="Workspace Performance"
              subtitle="This month"
              action={<span className="text-xs text-brand-muted">Live score</span>}
            >
              <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                <div className="flex items-center justify-center">
                  <ScoreRing value={performanceScore} />
                </div>
                <div className="space-y-3">
                  <ProgressRow label="Lead conversion" detail="Leads moving into deals" value={conversionPct} />
                  <ProgressRow label="SOP completion" detail="Tracked process runs" value={stats.sopCompletion} />
                  <ProgressRow label="Brand readiness" detail="Profile, logo, colors, type, voice" value={stats.brandReadiness} />
                </div>
              </div>
            </Panel>

            <Panel
              title="Brand Studio Preview"
              subtitle="Current profile and workspace identity"
              action={
                <Link
                  href="/app/brand-assets"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue"
                >
                  Open Studio <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <BrandPreview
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

function MetricTile({
  label,
  value,
  hint,
  delta,
  icon,
  color,
  href,
  points,
}: {
  label: string;
  value: string;
  hint: string;
  delta: number | null;
  icon: ReactNode;
  color: string;
  href: string;
  points: number[];
}) {
  const isPositive = delta !== null && delta >= 0;
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-xl border border-brand-border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-elevated"
    >
      <div
        className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-bl-[4rem] opacity-[0.04]"
        style={{ backgroundColor: color }}
      />
      <div className="flex items-start justify-between gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm"
          style={{ backgroundColor: color }}
        >
          {icon}
        </div>
        <ArrowUpRight className="h-4 w-4 text-brand-muted opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-muted">
        {label}
      </div>
      <div className="mt-1 text-3xl font-semibold tracking-tight text-brand-deep">
        {value}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        {delta !== null ? (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              isPositive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {isPositive ? "+" : ""}
            {delta}%
          </span>
        ) : null}
        <span className="text-xs text-brand-muted">
          {delta !== null ? "vs last 30 days" : hint}
        </span>
      </div>
      {delta !== null ? (
        <div className="mt-0.5 text-[11px] text-brand-muted">{hint}</div>
      ) : null}
      <Sparkline points={points} color={color} />
    </Link>
  );
}

function PipelineFunnel({
  stages,
  total,
}: {
  stages: {
    id: string;
    name: string;
    value: number;
    dealCount: number;
    color: string;
    percent: number;
  }[];
  total: number;
}) {
  const rows =
    stages.length > 0
      ? stages
      : [
          {
            id: "open",
            name: "Open Pipeline",
            value: total,
            dealCount: 0,
            color: "#2563EB",
            percent: total > 0 ? 100 : 0,
          },
        ];
  const max = Math.max(...rows.map((stage) => stage.value), 1);

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_190px]">
      <div className="space-y-1.5">
        {rows.slice(0, 6).map((stage, index) => {
          const width = Math.max(24, Math.round((stage.value / max) * 100));
          return (
            <div key={stage.id} className="flex justify-center">
              <div
                className="h-9 rounded-sm shadow-sm"
                style={{
                  width: `${Math.max(width - index * 4, 18)}%`,
                  backgroundColor: stage.color,
                  opacity: 1 - index * 0.06,
                }}
                title={`${stage.name}: ${formatCurrency(stage.value)}`}
              />
            </div>
          );
        })}
      </div>
      <div className="space-y-2">
        {rows.slice(0, 6).map((stage) => (
          <div key={stage.id} className="grid grid-cols-[10px_1fr_auto] items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
            <span className="truncate text-brand-muted">{stage.name}</span>
            <span className="font-semibold text-brand-deep">
              {formatCurrency(stage.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActionItem({
  title,
  detail,
  href,
  icon,
  color,
}: {
  title: string;
  detail: string;
  href: string;
  icon: ReactNode;
  color: string;
}) {
  return (
    <Link href={href} className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-brand-deep">
          {title}
        </span>
        <span className="block truncate text-xs text-brand-muted">{detail}</span>
      </span>
      <ChevronRight className="h-4 w-4 text-brand-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function IntegrationRow({
  integration,
}: {
  integration: {
    provider: string;
    name: string;
    logo_url: string | null;
    status: string;
    externalAccount: string | null;
    accountCount: number;
  };
}) {
  const connected = integration.status === "connected";
  return (
    <div className="flex items-center gap-3">
      <IntegrationLogo
        provider={integration.provider}
        name={integration.name}
        logoUrl={integration.logo_url}
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-brand-deep">
          {integration.name}
        </div>
        <div className="truncate text-xs text-brand-muted">
          {integration.externalAccount ??
            `${formatNumber(integration.accountCount)} linked accounts`}
        </div>
      </div>
      <span
        className={
          connected
            ? "rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700"
            : "rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700"
        }
      >
        {connected ? "Connected" : titleCase(integration.status)}
      </span>
    </div>
  );
}

function IntegrationLogo({
  provider,
  name,
  logoUrl,
}: {
  provider: string;
  name: string;
  logoUrl: string | null;
}) {
  const src = logoUrl ?? providerLogo(provider);
  if (src) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-5 w-5 object-contain" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-brand-blue">
      {initialsFrom(name)}
    </span>
  );
}

function ClientProfileCard({
  client,
}: {
  client: {
    id: string;
    name: string;
    status: string | null;
    health: string | null;
    account_value: number | string | null;
    renewal_date: string | null;
    company: { name: string | null } | null;
    contact: {
      first_name: string | null;
      last_name: string | null;
      email: string | null;
      phone: string | null;
      title: string | null;
    } | null;
  };
}) {
  const contactName = [client.contact?.first_name, client.contact?.last_name]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Avatar name={client.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-brand-deep">
            {client.name}
          </div>
          <div className="truncate text-sm text-brand-muted">
            {client.company?.name ?? "Direct account"}
          </div>
        </div>
        <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-semibold capitalize text-brand-blue">
          {client.health ?? "good"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <MiniDatum label="Account value" value={formatCurrency(Number(client.account_value ?? 0))} />
        <MiniDatum
          label="Renewal"
          value={
            client.renewal_date
              ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
                  new Date(client.renewal_date)
                )
              : "Not set"
          }
        />
      </div>
      <div className="rounded-lg bg-slate-50 p-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
          Primary contact
        </div>
        <div className="mt-1 truncate text-sm font-semibold text-brand-deep">
          {contactName || "No contact assigned"}
        </div>
        <div className="truncate text-xs text-brand-muted">
          {client.contact?.title ?? client.contact?.email ?? "Add contact detail"}
        </div>
      </div>
      <Link
        href={`/app/clients/${client.id}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue"
      >
        Open profile <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function ScheduleRow({
  item,
}: {
  item: {
    id: string;
    type: "task" | "meeting";
    title: string;
    subtitle: string;
    date: string;
    href: string;
  };
}) {
  const date = new Date(item.date);
  return (
    <Link href={item.href} className="group grid grid-cols-[54px_1fr] gap-3">
      <div className="rounded-lg bg-slate-50 px-2 py-2 text-center ring-1 ring-brand-border">
        <div className="text-[10px] font-semibold uppercase text-brand-blue">
          {new Intl.DateTimeFormat("en", { month: "short" }).format(date)}
        </div>
        <div className="text-lg font-semibold leading-tight text-brand-deep">
          {new Intl.DateTimeFormat("en", { day: "2-digit" }).format(date)}
        </div>
      </div>
      <div className="min-w-0 border-b border-brand-border pb-3 group-last:border-b-0">
        <div className="flex items-start justify-between gap-2">
          <div className="truncate text-sm font-semibold text-brand-deep">
            {item.title}
          </div>
          <div className="shrink-0 text-xs text-brand-muted">
            {new Intl.DateTimeFormat("en", {
              hour: "numeric",
              minute: "2-digit",
            }).format(date)}
          </div>
        </div>
        <div className="truncate text-xs text-brand-muted">{item.subtitle}</div>
      </div>
    </Link>
  );
}

function BrandPreview({
  brandName,
  tagline,
  logoUrl,
  color,
  readiness,
}: {
  brandName: string;
  tagline: string;
  logoUrl: string | null;
  color: string | null;
  readiness: number;
}) {
  const accent = color ?? "#2563EB";
  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-lg bg-[#071126] p-5 text-white"
        style={{ "--accent": accent } as CSSProperties}
      >
        <div className="absolute right-[-40px] top-[-50px] h-36 w-36 rounded-full bg-[var(--accent)] opacity-25 blur-2xl" />
        <div className="relative flex min-h-[140px] flex-col justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo logoUrl={logoUrl} name={brandName} />
            <div>
              <div className="text-sm font-semibold">{brandName}</div>
              <div className="text-xs text-slate-300">Workspace identity</div>
            </div>
          </div>
          <div>
            <div className="max-w-[280px] text-2xl font-semibold leading-tight">
              {tagline}
            </div>
            <div className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-300">
              Brand consistency
            </div>
          </div>
        </div>
      </div>
      <ProgressRow
        label="Brand Consistency Score"
        detail="Profile, assets, colors, and voice"
        value={readiness}
      />
    </div>
  );
}

function BrandLogo({ logoUrl, name }: { logoUrl: string | null; name: string }) {
  if (logoUrl) {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="" className="h-7 w-7 object-contain" />
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold ring-1 ring-white/20">
      {initialsFrom(name)}
    </span>
  );
}

function MiniDatum({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
        {label}
      </div>
      <div className="mt-1 truncate text-sm font-semibold text-brand-deep">
        {value}
      </div>
    </div>
  );
}

function ScoreRing({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const grade =
    clamped >= 80 ? "Excellent" : clamped >= 60 ? "Good" : clamped >= 40 ? "Fair" : "Needs work";
  const gradeColor =
    clamped >= 80
      ? "text-emerald-600"
      : clamped >= 60
        ? "text-brand-blue"
        : clamped >= 40
          ? "text-amber-600"
          : "text-red-600";
  const arcColor = clamped >= 80 ? "#10B981" : clamped >= 60 ? "#2563EB" : clamped >= 40 ? "#F59E0B" : "#EF4444";
  return (
    <div
      className="flex h-36 w-36 items-center justify-center rounded-full shadow-sm ring-4 ring-slate-100"
      style={{
        background: `conic-gradient(${arcColor} 0 ${clamped}%, #F1F5F9 ${clamped}% 100%)`,
      }}
    >
      <div className="flex h-[112px] w-[112px] flex-col items-center justify-center rounded-full bg-white">
        <div className="text-3xl font-semibold tracking-tight text-brand-deep">
          {clamped}%
        </div>
        <div className={`text-[11px] font-semibold ${gradeColor}`}>{grade}</div>
      </div>
    </div>
  );
}


type Relation<T> = T | T[] | null | undefined;

type Profile = {
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

function pickRelation<T>(value: Relation<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function providerLogo(provider: string) {
  const key = provider.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const domain = PROVIDER_LOGO_DOMAINS[key];
  return domain
    ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
    : null;
}

const PROVIDER_LOGO_DOMAINS: Record<string, string> = {
  canva: "canva.com",
  docusign: "docusign.com",
  dropbox: "dropbox.com",
  google: "google.com",
  google_workspace: "workspace.google.com",
  hubspot: "hubspot.com",
  mailchimp: "mailchimp.com",
  meta: "meta.com",
  meta_ads: "facebook.com/business",
  microsoft: "microsoft.com",
  microsoft_365: "microsoft365.com",
  quickbooks: "quickbooks.intuit.com",
  salesforce: "salesforce.com",
  slack: "slack.com",
  stripe: "stripe.com",
  zapier: "zapier.com",
};

function titleCase(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatRelativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < hour) return `${Math.max(1, Math.round(diff / minute))}m ago`;
  if (diff < day) return `${Math.round(diff / hour)}h ago`;
  return `${Math.round(diff / day)}d ago`;
}

function formatWeekRange(anchor: Date) {
  const start = new Date(anchor);
  const end = new Date(anchor);
  end.setDate(end.getDate() + 6);
  const monthDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
  return `${monthDay.format(start)} - ${monthDay.format(end)}, ${end.getFullYear()}`;
}
