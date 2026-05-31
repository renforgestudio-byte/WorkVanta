import Link from "next/link";
import {
  Users,
  Plug2,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { MetricGrid } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { IntegrationRow } from "@/components/ui/integration-row";
import { DashboardBrandPreview } from "@/components/dashboard/brand-preview";
import { RoleBreakdown, type RoleCount } from "@/components/settings/role-breakdown";
import { SettingsChangeRow } from "@/components/settings/settings-change-row";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { updateWorkspaceSettings } from "@/app/actions/settings";
import { formatNumber } from "@/lib/utils";
import {
  getMembers,
  listIntegrationCatalog,
  listWorkspaceAuditLogs,
} from "@/lib/services";

export const metadata = { title: "Workspace settings" };

const INDUSTRIES = [
  { value: "real_estate", label: "Real Estate" },
  { value: "contractor", label: "Contractor / Field Service" },
  { value: "local_business", label: "Local Business" },
  { value: "healthcare", label: "Clinic / Healthcare" },
  { value: "other", label: "Other" },
];

const ROLE_META: { role: string; label: string; color: string }[] = [
  { role: "owner", label: "Workspace Owners", color: "#7C3AED" },
  { role: "admin", label: "Admins", color: "#2563EB" },
  { role: "manager", label: "Managers", color: "#0EA5E9" },
  { role: "member", label: "Members", color: "#10B981" },
  { role: "viewer", label: "Viewers", color: "#94A3B8" },
];

type Member = {
  role: string;
  joined_at: string;
  profiles:
    | { id: string; email: string; full_name: string | null; avatar_url: string | null }
    | { id: string; email: string; full_name: string | null; avatar_url: string | null }[]
    | null;
};

export default async function WorkspaceSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const ws = ctx.workspace;
  const canEdit = hasPermission(ctx.role, "workspace.update");

  const [membersData, integrations, auditLogs] = await Promise.all([
    getMembers(ws.id),
    listIntegrationCatalog(ws.id),
    listWorkspaceAuditLogs(ws.id, 5),
  ]);
  const members = membersData as Member[];

  const memberCount = members.length;
  const connected = integrations.filter((i) => i.connection?.status === "connected");
  const adminCount = members.filter((m) => m.role === "owner" || m.role === "admin").length;

  // Role distribution (real)
  const roleCounts: RoleCount[] = ROLE_META.map((meta) => ({
    ...meta,
    count: members.filter((m) => m.role === meta.role).length,
  }));

  // Owner profile (real)
  const ownerMember = members.find((m) => m.role === "owner");
  const ownerProfile = ownerMember
    ? Array.isArray(ownerMember.profiles)
      ? ownerMember.profiles[0]
      : ownerMember.profiles
    : null;

  // Setup score (real completeness)
  const setupSignals = [
    Boolean(ws.name),
    Boolean(ws.logo_url),
    Boolean(ws.brand_color),
    Boolean(ws.industry),
    memberCount > 1,
    connected.length > 0,
  ];
  const setupScore = Math.round(
    (setupSignals.filter(Boolean).length / setupSignals.length) * 100
  );

  const industryLabel =
    INDUSTRIES.find((i) => i.value === ws.industry)?.label ?? ws.industry;

  return (
    <DashboardShell
      title="Workspace Settings"
      subtitle="Manage your workspace preferences, team defaults, and integrations."
    >
      <SettingsSubnav />

      <div className="space-y-5">
        {/* KPI row */}
        <MetricGrid
          cols={4}
          metrics={[
            {
              label: "Workspace Members",
              value: formatNumber(memberCount),
              hint: `${formatNumber(adminCount)} admins & owners`,
              icon: <Users className="h-5 w-5" />,
              iconBg: "bg-blue-100 text-blue-600",
              sparklineColor: "#2563EB",
              href: "/app/settings/team",
            },
            {
              label: "Integrations Connected",
              value: formatNumber(connected.length),
              hint: `of ${formatNumber(integrations.length)} available`,
              icon: <Plug2 className="h-5 w-5" />,
              iconBg: "bg-emerald-100 text-emerald-600",
              sparklineColor: "#10B981",
              href: "/app/settings/integrations",
            },
            {
              label: "Setup Score",
              value: `${setupScore}%`,
              hint: setupScore >= 80 ? "Looking great" : "Finish setup",
              icon: <ShieldCheck className="h-5 w-5" />,
              iconBg: "bg-amber-100 text-amber-600",
              sparklineColor: "#D97706",
            },
            {
              label: "Industry",
              value: industryLabel,
              hint: "Drives vertical modules",
              icon: <Building2 className="h-5 w-5" />,
              iconBg: "bg-violet-100 text-violet-600",
              sparklineColor: "#7C3AED",
            },
          ]}
        />

        {/* Details + Branding */}
        <div className="grid gap-5 xl:grid-cols-3">
          <Panel title="Workspace Details" subtitle="Identity and ownership" className="xl:col-span-2">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Detail label="Workspace name" value={ws.name} />
              <Detail label="Workspace ID" value={ws.slug} mono />
              <Detail label="Industry" value={industryLabel} />
              <Detail
                label="Created"
                value={new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }).format(new Date(ws.created_at))}
              />
              <Detail
                label="Owner"
                value={ownerProfile?.full_name ?? ownerProfile?.email ?? "—"}
              />
              <Detail label="Members" value={`${formatNumber(memberCount)} active`} />
            </dl>
          </Panel>

          <Panel title="Branding" subtitle="Logo and brand color">
            <DashboardBrandPreview
              brandName={ws.name}
              tagline="Business command center"
              logoUrl={ws.logo_url}
              color={ws.brand_color}
              readiness={setupScore}
            />
          </Panel>
        </div>

        {/* Permissions + Connected apps */}
        <div className="grid gap-5 xl:grid-cols-3">
          <Panel
            title="Permissions Summary"
            subtitle="Members by role"
            action={
              <Link href="/app/settings/team" className="text-xs font-semibold text-brand-blue">
                Manage
              </Link>
            }
          >
            <RoleBreakdown roles={roleCounts} total={memberCount} />
          </Panel>

          <Panel
            title="Connected Apps"
            subtitle={`${connected.length} connected`}
            className="xl:col-span-2"
            action={
              <Link
                href="/app/settings/integrations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {connected.length === 0 ? (
              <EmptyState
                icon={<Plug2 className="h-5 w-5" />}
                title="No connected apps"
                description="Connect tools to sync data into your workspace."
                className="border-0 bg-brand-subtle py-9"
              />
            ) : (
              <div className="divide-y divide-brand-border/60">
                {connected.slice(0, 6).map((i) => (
                  <IntegrationRow
                    key={i.id}
                    integration={{
                      id: i.id,
                      provider: i.provider,
                      name: i.name,
                      logo_url: i.logo_url,
                      status: i.connection?.status ?? "not_connected",
                      externalAccount: i.connection?.external_account_label ?? null,
                      accountCount: 0,
                    }}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Edit form (editors only) + Recent changes */}
        <div className="grid gap-5 xl:grid-cols-3">
          {canEdit ? (
            <Panel title="Edit Workspace" subtitle="Update identity and branding" className="xl:col-span-2">
              <form
                action={async (fd) => {
                  "use server";
                  await updateWorkspaceSettings(fd);
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field name="name" label="Workspace name" required defaultValue={ws.name} />
                  <Field
                    name="brand_color"
                    label="Brand color"
                    type="text"
                    defaultValue={ws.brand_color ?? ""}
                    hint="Hex, e.g. #2563EB"
                  />
                </div>
                <Select
                  name="industry"
                  label="Industry"
                  options={INDUSTRIES}
                  defaultValue={ws.industry}
                  hint="Drives which vertical modules are preselected."
                />
                <div className="flex justify-end border-t border-brand-border pt-4">
                  <SubmitButton pendingLabel="Saving…">Save workspace</SubmitButton>
                </div>
              </form>
            </Panel>
          ) : (
            <Panel title="Edit Workspace" subtitle="Update identity and branding" className="xl:col-span-2">
              <div className="flex items-center gap-3 rounded-lg bg-brand-subtle p-4 text-sm text-brand-muted">
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
                Only workspace owners and admins can edit these settings.
              </div>
            </Panel>
          )}

          <Panel
            title="Recent Changes"
            subtitle="Workspace activity"
            action={
              <Link href="/app/settings/audit-logs" className="text-xs font-semibold text-brand-blue">
                View all
              </Link>
            }
          >
            {auditLogs.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No changes yet"
                description="Workspace configuration changes appear here."
                className="border-0 bg-brand-subtle py-9"
              />
            ) : (
              <div className="divide-y divide-brand-border/60">
                {auditLogs.map((log) => (
                  <SettingsChangeRow
                    key={log.id}
                    title={titleize(log.action)}
                    category="Workspace"
                    actorName={log.actor_name}
                    at={log.created_at}
                    icon={<Building2 className="h-4 w-4" />}
                    iconBg="bg-violet-50 text-violet-600"
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}

function Detail({
  label,
  value,
  mono,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm font-medium text-brand-deep ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function titleize(action: string): string {
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
