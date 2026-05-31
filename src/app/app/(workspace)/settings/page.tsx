import Link from "next/link";
import {
  Users,
  UsersRound,
  Plug2,
  CreditCard,
  ShieldCheck,
  Settings as SettingsIcon,
  Building2,
  Bell,
  Sparkles,
  ScrollText,
  Palette,
  Mail,
  KeyRound,
  Activity,
  ArrowRight,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { MetricGrid } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { SettingsModuleCard } from "@/components/settings/settings-module-card";
import { SettingsChangeRow } from "@/components/settings/settings-change-row";
import { SetupChecklist, type ChecklistItem } from "@/components/settings/setup-checklist";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getMembers,
  listPendingInvitations,
  listIntegrationCatalog,
  getSubscription,
  listWorkspaceAuditLogs,
} from "@/lib/services";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await requireWorkspaceContext();
  const ws = ctx.workspace;

  const [members, pending, integrations, billing, auditLogs] = await Promise.all([
    getMembers(ws.id),
    listPendingInvitations(ws.id),
    listIntegrationCatalog(ws.id),
    getSubscription(ws.id),
    listWorkspaceAuditLogs(ws.id, 6),
  ]);

  const memberCount = members.length;
  const pendingCount = pending.length;
  const connectedIntegrations = integrations.filter(
    (i) => i.connection?.status === "connected"
  ).length;
  const totalIntegrations = integrations.length;

  const sub = billing.subscription as { status?: string; plan?: string } | null;
  const billingStatus = sub?.status
    ? sub.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Free";
  const planName = sub?.plan
    ? `${sub.plan.replace(/\b\w/g, (c) => c.toUpperCase())} plan`
    : "Free plan";

  // Real "Setup Score" from concrete workspace-completeness signals (no guessing).
  const setupSignals = [
    Boolean(ws.name),
    Boolean(ws.logo_url),
    Boolean(ws.brand_color),
    Boolean(ws.industry),
    memberCount > 1,
    connectedIntegrations > 0,
  ];
  const setupScore = Math.round(
    (setupSignals.filter(Boolean).length / setupSignals.length) * 100
  );

  // Quick-setup checklist — all derived from real state.
  const checklist: ChecklistItem[] = [
    {
      title: "Set up workspace profile",
      description: "Workspace name and industry",
      status: ws.name && ws.industry ? "completed" : "in_progress",
    },
    {
      title: "Add branding",
      description: "Logo and brand color",
      status:
        ws.logo_url && ws.brand_color
          ? "completed"
          : ws.logo_url || ws.brand_color
          ? "in_progress"
          : "pending",
    },
    {
      title: "Invite team members",
      description: "Add teammates and assign roles",
      status: memberCount > 1 ? "completed" : pendingCount > 0 ? "in_progress" : "pending",
    },
    {
      title: "Connect integrations",
      description: "Connect tools you use every day",
      status: connectedIntegrations > 0 ? "completed" : "pending",
    },
  ];

  const modules = [
    {
      title: "Workspace",
      description: "Configure workspace details, branding, and defaults.",
      href: "/app/settings/workspace",
      icon: <Building2 className="h-5 w-5" />,
      iconBg: "bg-violet-50 text-violet-600",
      ctaLabel: "Manage workspace",
    },
    {
      title: "Users & Roles",
      description: "Manage team members, roles, and permission levels.",
      href: "/app/settings/team",
      icon: <UsersRound className="h-5 w-5" />,
      iconBg: "bg-blue-50 text-blue-600",
      ctaLabel: "Manage users",
      badge: `${formatNumber(memberCount)} ${memberCount === 1 ? "user" : "users"}`,
    },
    {
      title: "Notifications",
      description: "Customize email, in-app, and notification preferences.",
      href: "/app/settings/preferences",
      icon: <Bell className="h-5 w-5" />,
      iconBg: "bg-amber-50 text-amber-600",
      ctaLabel: "Manage notifications",
    },
    {
      title: "Security",
      description: "Configure security settings, 2FA, and access controls.",
      href: "/app/settings/security",
      icon: <ShieldCheck className="h-5 w-5" />,
      iconBg: "bg-emerald-50 text-emerald-600",
      ctaLabel: "Manage security",
    },
    {
      title: "Billing & Plan",
      description: "View plan details, billing history, and payment methods.",
      href: "/app/billing",
      icon: <CreditCard className="h-5 w-5" />,
      iconBg: "bg-rose-50 text-rose-600",
      ctaLabel: "Manage billing",
      badge: planName,
    },
    {
      title: "Integrations",
      description: "Connect and manage third-party apps and services.",
      href: "/app/settings/integrations",
      icon: <Plug2 className="h-5 w-5" />,
      iconBg: "bg-teal-50 text-teal-600",
      ctaLabel: "Manage integrations",
      badge: `${formatNumber(connectedIntegrations)} active`,
    },
    {
      title: "AI Provider",
      description: "Configure AI models, keys, and usage for the workspace.",
      href: "/app/settings/ai-provider",
      icon: <Sparkles className="h-5 w-5" />,
      iconBg: "bg-indigo-50 text-indigo-600",
      ctaLabel: "Manage AI",
    },
    {
      title: "Preferences",
      description: "Set default views, date format, and productivity options.",
      href: "/app/settings/preferences",
      icon: <SettingsIcon className="h-5 w-5" />,
      iconBg: "bg-slate-100 text-slate-600",
      ctaLabel: "Manage preferences",
    },
    {
      title: "Audit Logs",
      description: "Review the workspace audit trail for compliance.",
      href: "/app/settings/audit-logs",
      icon: <ScrollText className="h-5 w-5" />,
      iconBg: "bg-cyan-50 text-cyan-600",
      ctaLabel: "View logs",
    },
  ];

  return (
    <DashboardShell
      title="Settings Dashboard"
      subtitle="Manage your workspace preferences, configuration, and connected tools."
      meta={
        <span className="pill bg-brand-surface text-brand-muted ring-1 ring-brand-border">
          {ws.name}
        </span>
      }
    >
      <div className="space-y-5">
        {/* KPI row */}
        <MetricGrid
          cols={5}
          metrics={[
            {
              label: "Team Members",
              value: formatNumber(memberCount),
              hint: pendingCount > 0 ? `${pendingCount} pending invites` : "All active",
              icon: <Users className="h-5 w-5" />,
              iconBg: "bg-blue-100 text-blue-600",
              sparklineColor: "#2563EB",
              href: "/app/settings/team",
            },
            {
              label: "Active Integrations",
              value: formatNumber(connectedIntegrations),
              hint: `of ${formatNumber(totalIntegrations)} available`,
              icon: <Plug2 className="h-5 w-5" />,
              iconBg: "bg-emerald-100 text-emerald-600",
              sparklineColor: "#10B981",
              href: "/app/settings/integrations",
            },
            {
              label: "Pending Invites",
              value: formatNumber(pendingCount),
              hint: pendingCount > 0 ? "Awaiting acceptance" : "None outstanding",
              icon: <Mail className="h-5 w-5" />,
              iconBg: "bg-violet-100 text-violet-600",
              sparklineColor: "#7C3AED",
              href: "/app/settings/team",
            },
            {
              label: "Setup Score",
              value: `${setupScore}%`,
              hint: setupScore >= 80 ? "Looking great" : "Finish setup",
              tooltip:
                "Workspace completeness across profile, branding, team, and integrations",
              icon: <ShieldCheck className="h-5 w-5" />,
              iconBg: "bg-amber-100 text-amber-600",
              sparklineColor: "#D97706",
            },
            {
              label: "Billing Status",
              value: billingStatus,
              hint: planName,
              icon: <CreditCard className="h-5 w-5" />,
              iconBg: "bg-rose-100 text-rose-600",
              sparklineColor: "#E11D48",
              href: "/app/billing",
            },
          ]}
        />

        {/* Modules grid + right rail */}
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* Settings modules */}
          <Panel
            title="Settings Modules"
            subtitle="Jump into any configuration area"
            seamless
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((m) => (
                <SettingsModuleCard key={m.title} {...m} />
              ))}
            </div>
          </Panel>

          {/* Right rail */}
          <div className="space-y-5">
            <Panel
              title="Recent Setting Changes"
              subtitle="Latest configuration activity"
              action={
                <Link
                  href="/app/settings/audit-logs"
                  className="text-xs font-semibold text-brand-blue"
                >
                  View all
                </Link>
              }
            >
              {auditLogs.length === 0 ? (
                <EmptyState
                  icon={<Activity className="h-5 w-5" />}
                  title="No changes yet"
                  description="Configuration changes across your workspace will appear here."
                  className="border-0 bg-brand-subtle py-9"
                />
              ) : (
                <div className="divide-y divide-brand-border/60">
                  {auditLogs.map((log) => {
                    const meta = describeAction(log.action);
                    return (
                      <SettingsChangeRow
                        key={log.id}
                        title={meta.title}
                        category={meta.category}
                        actorName={log.actor_name}
                        at={log.created_at}
                        icon={meta.icon}
                        iconBg={meta.iconBg}
                      />
                    );
                  })}
                </div>
              )}
            </Panel>

            <Panel
              title="Quick Setup Checklist"
              subtitle="Finish configuring your workspace"
              action={
                <Link
                  href="/app/settings/workspace"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue"
                >
                  Continue setup <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <SetupChecklist items={checklist} />
            </Panel>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

/* ── Map an audit action string to a human label + icon ── */

function describeAction(action: string): {
  title: string;
  category: string;
  icon: ReactNode;
  iconBg: string;
} {
  const a = action.toLowerCase();

  if (a.includes("security") || a.includes("2fa") || a.includes("password")) {
    return {
      title: titleize(action),
      category: "Security",
      icon: <KeyRound className="h-4 w-4" />,
      iconBg: "bg-emerald-50 text-emerald-600",
    };
  }
  if (a.includes("member") || a.includes("invite") || a.includes("role")) {
    return {
      title: titleize(action),
      category: "Users & Roles",
      icon: <UsersRound className="h-4 w-4" />,
      iconBg: "bg-blue-50 text-blue-600",
    };
  }
  if (a.includes("integration") || a.includes("connect")) {
    return {
      title: titleize(action),
      category: "Integrations",
      icon: <Plug2 className="h-4 w-4" />,
      iconBg: "bg-teal-50 text-teal-600",
    };
  }
  if (a.includes("notification")) {
    return {
      title: titleize(action),
      category: "Notifications",
      icon: <Bell className="h-4 w-4" />,
      iconBg: "bg-amber-50 text-amber-600",
    };
  }
  if (a.includes("billing") || a.includes("payment") || a.includes("plan")) {
    return {
      title: titleize(action),
      category: "Billing & Plan",
      icon: <CreditCard className="h-4 w-4" />,
      iconBg: "bg-rose-50 text-rose-600",
    };
  }
  if (a.includes("brand") || a.includes("workspace")) {
    return {
      title: titleize(action),
      category: "Workspace",
      icon: <Palette className="h-4 w-4" />,
      iconBg: "bg-violet-50 text-violet-600",
    };
  }
  return {
    title: titleize(action),
    category: "General",
    icon: <SettingsIcon className="h-4 w-4" />,
    iconBg: "bg-slate-100 text-slate-600",
  };
}

function titleize(action: string): string {
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
