import Link from "next/link";
import { headers } from "next/headers";
import {
  ShieldCheck,
  KeyRound,
  Smartphone,
  MailCheck,
  Clock,
  Monitor,
  LogOut,
  CheckCircle2,
  Circle,
  Activity,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { MetricGrid } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { SettingsChangeRow } from "@/components/settings/settings-change-row";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listWorkspaceAuditLogs } from "@/lib/services";

export const metadata = { title: "Security & Access" };

export default async function SecuritySettingsPage() {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const [{ data: userData }, factorsResult, auditLogs, headerList] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase.auth.mfa.listFactors(),
      listWorkspaceAuditLogs(ctx.workspace.id, 6),
      headers(),
    ]);

  const user = userData?.user ?? null;
  const verifiedFactors =
    factorsResult.data?.all?.filter((f) => f.status === "verified") ?? [];
  const twoFactorEnabled = verifiedFactors.length > 0;
  const emailVerified = Boolean(user?.email_confirmed_at ?? user?.confirmed_at);
  const lastSignIn = user?.last_sign_in_at ?? null;
  const identities = user?.identities ?? [];
  const currentDevice = describeUserAgent(headerList.get("user-agent"));

  // Real security score from concrete auth signals
  const signals = [emailVerified, twoFactorEnabled, Boolean(lastSignIn)];
  const securityScore = Math.round(
    (signals.filter(Boolean).length / signals.length) * 100
  );
  const scoreLabel =
    securityScore >= 80 ? "Excellent" : securityScore >= 50 ? "Good" : "Needs work";

  const securityAuditLogs = auditLogs.filter((l) =>
    /security|password|2fa|mfa|login|sign/i.test(l.action)
  );
  const changeRows = securityAuditLogs.length > 0 ? securityAuditLogs : auditLogs;

  const tips = [
    { label: "Use a strong, unique password", done: true },
    { label: "Verify your email address", done: emailVerified },
    { label: "Enable two-factor authentication", done: twoFactorEnabled },
  ];

  return (
    <DashboardShell
      title="Security & Access"
      subtitle="Manage your account security, access, and authentication settings."
    >
      <SettingsSubnav />

      <div className="space-y-5">
        {/* Overview KPIs */}
        <MetricGrid
          cols={4}
          metrics={[
            {
              label: "Security Score",
              value: scoreLabel,
              hint: `${securityScore}% of checks passed`,
              tooltip: "Based on email verification, 2FA, and recent sign-in",
              icon: <ShieldCheck className="h-5 w-5" />,
              iconBg: "bg-emerald-100 text-emerald-600",
              sparklineColor: "#10B981",
            },
            {
              label: "Two-Factor Auth",
              value: twoFactorEnabled ? "Enabled" : "Off",
              hint: twoFactorEnabled
                ? `${verifiedFactors.length} factor${verifiedFactors.length === 1 ? "" : "s"}`
                : "Add an extra layer",
              icon: <Smartphone className="h-5 w-5" />,
              iconBg: twoFactorEnabled
                ? "bg-blue-100 text-blue-600"
                : "bg-amber-100 text-amber-600",
              sparklineColor: "#2563EB",
            },
            {
              label: "Email Verified",
              value: emailVerified ? "Verified" : "Unverified",
              hint: user?.email ?? ctx.user.email,
              icon: <MailCheck className="h-5 w-5" />,
              iconBg: emailVerified
                ? "bg-violet-100 text-violet-600"
                : "bg-amber-100 text-amber-600",
              sparklineColor: "#7C3AED",
            },
            {
              label: "Last Login",
              value: lastSignIn ? formatDate(lastSignIn) : "—",
              hint: lastSignIn ? formatTime(lastSignIn) : "No record",
              icon: <Clock className="h-5 w-5" />,
              iconBg: "bg-slate-100 text-slate-600",
              sparklineColor: "#64748B",
            },
          ]}
        />

        {/* Password + 2FA + Tips */}
        <div className="grid gap-5 xl:grid-cols-3">
          <Panel title="Password" subtitle="Keep your account secure">
            <p className="text-sm text-brand-muted">
              Change your password through the secure reset flow. We&apos;ll email{" "}
              <strong className="text-brand-deep">
                {user?.email ?? ctx.user.email}
              </strong>{" "}
              a link to set a new one.
            </p>
            <Link href="/forgot-password" className="btn-secondary mt-4 h-9 px-3 text-sm">
              <KeyRound className="h-4 w-4" />
              Send reset link
            </Link>
          </Panel>

          <Panel title="Two-Factor Authentication" subtitle="Add an extra layer of security">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm text-brand-muted">Status</div>
                <div
                  className={`mt-0.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    twoFactorEnabled
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      twoFactorEnabled ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {twoFactorEnabled ? "Enabled" : "Not enabled"}
                </div>
              </div>
              <Smartphone className="h-8 w-8 text-brand-muted/40" />
            </div>
            {twoFactorEnabled ? (
              <ul className="mt-4 space-y-2">
                {verifiedFactors.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center gap-2 rounded-lg bg-brand-subtle px-3 py-2 text-sm"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    <span className="font-medium text-brand-deep">
                      {f.friendly_name ||
                        f.factor_type?.toUpperCase() ||
                        "Authenticator"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-xs text-brand-muted">
                Two-factor authentication isn&apos;t set up yet. Enroll an
                authenticator app to require a second step at sign-in.
              </p>
            )}
          </Panel>

          <Panel title="Security Tips" subtitle="Recommended best practices">
            <ul className="space-y-3">
              {tips.map((tip) => (
                <li key={tip.label} className="flex items-center gap-2.5">
                  {tip.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <span
                    className={`text-sm ${tip.done ? "text-brand-deep" : "text-brand-muted"}`}
                  >
                    {tip.label}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* Current session + sign-in methods + recent activity */}
        <div className="grid gap-5 xl:grid-cols-3">
          <Panel title="Current Session" subtitle="The device you're signed in on now">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Monitor className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-brand-deep">
                    {currentDevice}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    This device
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-brand-muted">
                  {lastSignIn ? `Signed in ${formatRelative(lastSignIn)}` : "Active now"}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-brand-muted">
              Full session and device history requires session tracking, which
              isn&apos;t enabled for this workspace.
            </p>
            <Link href="/auth/signout" className="btn-secondary mt-4 h-9 px-3 text-sm">
              <LogOut className="h-4 w-4" />
              Sign out
            </Link>
          </Panel>

          <Panel title="Sign-in Methods" subtitle="Providers linked to your account">
            {identities.length === 0 ? (
              <EmptyState
                icon={<KeyRound className="h-5 w-5" />}
                title="No linked providers"
                description="Connected sign-in providers will appear here."
                className="border-0 bg-brand-subtle py-9"
              />
            ) : (
              <ul className="divide-y divide-brand-border/60">
                {identities.map((id) => (
                  <li
                    key={id.identity_id ?? id.provider}
                    className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="text-sm font-medium capitalize text-brand-deep">
                      {id.provider}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Linked
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent Security Activity" subtitle="Latest account events">
            {changeRows.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No activity yet"
                description="Security-related changes will appear here."
                className="border-0 bg-brand-subtle py-9"
              />
            ) : (
              <div className="divide-y divide-brand-border/60">
                {changeRows.slice(0, 5).map((log) => (
                  <SettingsChangeRow
                    key={log.id}
                    title={titleize(log.action)}
                    category="Security"
                    actorName={log.actor_name}
                    at={log.created_at}
                    icon={<KeyRound className="h-4 w-4" />}
                    iconBg="bg-emerald-50 text-emerald-600"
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

/* ── helpers ── */

function describeUserAgent(ua: string | null): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
    ? "Chrome"
    : /Firefox\//.test(ua)
    ? "Firefox"
    : /Safari\//.test(ua)
    ? "Safari"
    : "Browser";
  const os = /Mac OS X/.test(ua)
    ? "macOS"
    : /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
    ? "Android"
    : /(iPhone|iPad|iOS)/.test(ua)
    ? "iOS"
    : /Linux/.test(ua)
    ? "Linux"
    : "";
  return os ? `${browser} on ${os}` : browser;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}
function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = 60 * 1000,
    h = 60 * m,
    d = 24 * h;
  if (diff < h) return `${Math.max(1, Math.round(diff / m))}m ago`;
  if (diff < d) return `${Math.round(diff / h)}h ago`;
  return `${Math.round(diff / d)}d ago`;
}
function titleize(action: string): string {
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
