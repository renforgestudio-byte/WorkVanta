import {
  UserCircle,
  Mail,
  Phone,
  Globe,
  Languages,
  Activity,
  ShieldCheck,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Panel } from "@/components/ui/panel";
import { Avatar } from "@/components/ui/avatar";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState } from "@/components/ui/empty-state";
import {
  SetupChecklist,
  type ChecklistItem,
} from "@/components/settings/setup-checklist";
import { SettingsChangeRow } from "@/components/settings/settings-change-row";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { updateProfile } from "@/app/actions/settings";

export const metadata = { title: "Profile" };

const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "Eastern Time (US & Canada)" },
  { value: "America/Chicago", label: "Central Time (US & Canada)" },
  { value: "America/Denver", label: "Mountain Time (US & Canada)" },
  { value: "America/Los_Angeles", label: "Pacific Time (US & Canada)" },
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Paris", label: "Central European Time" },
  { value: "Asia/Manila", label: "Philippine Time" },
  { value: "Asia/Singapore", label: "Singapore Time" },
  { value: "Australia/Sydney", label: "Sydney Time" },
];

const LOCALES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "pt-BR", label: "Portuguese (Brazil)" },
  { value: "tl-PH", label: "Filipino" },
];

type AuditRow = {
  id: string;
  action: string;
  created_at: string;
  actor_name: string | null;
};

export default async function ProfileSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const [{ data: profileData }, { data: changesData }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name,email,phone,timezone,locale,avatar_url,created_at")
      .eq("id", ctx.user.id)
      .maybeSingle(),
    supabase
      .from("audit_logs")
      .select("id,action,created_at")
      .eq("workspace_id", ctx.workspace.id)
      .eq("actor_id", ctx.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const profile = (profileData ?? {}) as {
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    timezone?: string | null;
    locale?: string | null;
    avatar_url?: string | null;
    created_at?: string | null;
  };
  const recentChanges = (changesData ?? []) as AuditRow[];

  const displayName = profile.full_name ?? ctx.user.email.split("@")[0];

  // Real profile-strength signals
  const strengthItems: ChecklistItem[] = [
    {
      title: "Profile photo",
      description: "Add an avatar image",
      status: profile.avatar_url ? "completed" : "pending",
    },
    {
      title: "Full name",
      description: "Your display name across the workspace",
      status: profile.full_name ? "completed" : "pending",
    },
    {
      title: "Contact phone",
      description: "Reachable phone number",
      status: profile.phone ? "completed" : "pending",
    },
    {
      title: "Time zone",
      description: "Used for scheduling and reminders",
      status: profile.timezone ? "completed" : "pending",
    },
    {
      title: "Language",
      description: "Preferred display language",
      status: profile.locale ? "completed" : "pending",
    },
  ];
  const completedCount = strengthItems.filter((i) => i.status === "completed").length;
  const strengthPct = Math.round((completedCount / strengthItems.length) * 100);

  return (
    <DashboardShell
      title="Personal Information"
      subtitle="Manage your personal details and how you appear across WorkVanta."
    >
      <SettingsSubnav />

      <form
        action={async (fd) => {
          "use server";
          await updateProfile(fd);
        }}
        className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)_320px]"
      >
        {/* Left — photo + completion */}
        <div className="space-y-5">
          <Panel title="Profile Photo" subtitle="JPG, PNG or WEBP">
            <div className="flex flex-col items-center gap-4 py-2">
              <Avatar name={displayName} src={profile.avatar_url ?? null} size="lg" className="h-24 w-24 text-2xl" />
              <div className="text-center">
                <div className="text-sm font-semibold text-brand-deep">{displayName}</div>
                <div className="text-xs capitalize text-brand-muted">{ctx.role}</div>
              </div>
            </div>
          </Panel>

          <Panel title="Profile Completion" subtitle="How complete your profile is">
            <div className="flex items-center gap-4">
              <ScoreRing value={strengthPct} size="sm" />
              <p className="text-sm text-brand-muted">
                {strengthPct >= 100
                  ? "Your profile is complete."
                  : `${completedCount} of ${strengthItems.length} details added.`}
              </p>
            </div>
          </Panel>
        </div>

        {/* Center — personal details */}
        <Panel
          title="Personal Details"
          subtitle="These details are visible to your workspace"
          action={<SubmitButton pendingLabel="Saving…">Save Profile</SubmitButton>}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              name="full_name"
              label="Full Name"
              defaultValue={profile.full_name ?? ""}
              placeholder="Your name"
            />
            <Field
              label="Email Address"
              defaultValue={profile.email ?? ctx.user.email}
              disabled
              hint="Managed through account security."
            />
            <Field
              name="phone"
              label="Phone Number"
              defaultValue={profile.phone ?? ""}
              placeholder="+1 (555) 000-0000"
            />
            <Select
              name="timezone"
              label="Time Zone"
              options={TIMEZONES}
              defaultValue={profile.timezone ?? "UTC"}
            />
            <Select
              name="locale"
              label="Language"
              options={LOCALES}
              defaultValue={profile.locale ?? "en-US"}
            />
            <Field
              label="Member Since"
              defaultValue={
                profile.created_at
                  ? new Intl.DateTimeFormat("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(profile.created_at))
                  : "—"
              }
              disabled
            />
          </div>
        </Panel>

        {/* Right — strength + recent changes */}
        <div className="space-y-5">
          <Panel title="Profile Strength" subtitle={`${strengthPct}% complete`}>
            <SetupChecklist items={strengthItems} />
          </Panel>

          <Panel title="Recent Changes" subtitle="Your latest profile activity">
            {recentChanges.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No changes yet"
                description="Your profile updates will appear here."
                className="border-0 bg-brand-subtle py-9"
              />
            ) : (
              <div className="divide-y divide-brand-border/60">
                {recentChanges.map((c) => (
                  <SettingsChangeRow
                    key={c.id}
                    title={titleize(c.action)}
                    category="Profile"
                    actorName={profile.full_name ?? null}
                    at={c.created_at}
                    icon={iconForAction(c.action)}
                    iconBg="bg-blue-50 text-blue-600"
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </form>
    </DashboardShell>
  );
}

function iconForAction(action: string) {
  const a = action.toLowerCase();
  if (a.includes("phone")) return <Phone className="h-4 w-4" />;
  if (a.includes("email")) return <Mail className="h-4 w-4" />;
  if (a.includes("timezone") || a.includes("zone")) return <Globe className="h-4 w-4" />;
  if (a.includes("locale") || a.includes("language")) return <Languages className="h-4 w-4" />;
  if (a.includes("security") || a.includes("password")) return <ShieldCheck className="h-4 w-4" />;
  return <UserCircle className="h-4 w-4" />;
}

function titleize(action: string): string {
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
