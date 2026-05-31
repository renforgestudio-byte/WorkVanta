import {
  Building2,
  Clock,
  Globe,
  SlidersHorizontal,
  Activity,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Panel } from "@/components/ui/panel";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { SubmitButton } from "@/components/ui/submit-button";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState } from "@/components/ui/empty-state";
import {
  SetupChecklist,
  type ChecklistItem,
} from "@/components/settings/setup-checklist";
import { SettingsChangeRow } from "@/components/settings/settings-change-row";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { getWorkspaceSettings } from "@/lib/services/workspace-settings";
import {
  getMembers,
  listIntegrationCatalog,
  listWorkspaceAuditLogs,
} from "@/lib/services";
import { updateWorkspaceGeneralSettings } from "@/app/actions/settings";

export const metadata = { title: "General settings" };

const WORK_WEEKS = [
  { value: "mon_fri", label: "Monday – Friday" },
  { value: "mon_sat", label: "Monday – Saturday" },
  { value: "all", label: "All week" },
  { value: "custom", label: "Custom" },
];
const TIME_FORMATS = [
  { value: "12h", label: "12-hour (AM/PM)" },
  { value: "24h", label: "24-hour" },
];
const WEEK_START = [
  { value: "sunday", label: "Sunday" },
  { value: "monday", label: "Monday" },
];
const CURRENCIES = [
  { value: "USD", label: "USD – US Dollar ($)" },
  { value: "EUR", label: "EUR – Euro (€)" },
  { value: "GBP", label: "GBP – British Pound (£)" },
  { value: "CAD", label: "CAD – Canadian Dollar ($)" },
  { value: "AUD", label: "AUD – Australian Dollar ($)" },
  { value: "PHP", label: "PHP – Philippine Peso (₱)" },
  { value: "SGD", label: "SGD – Singapore Dollar ($)" },
];
const DATE_FORMATS = [
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
];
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
  { value: "en-US", label: "English (United States)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "tl-PH", label: "Filipino" },
];

const SYSTEM_PREFS: { name: string; label: string; description: string }[] = [
  { name: "allow_task_assignments", label: "Allow task assignments", description: "Members can assign tasks to others" },
  { name: "require_task_due_dates", label: "Require task due dates", description: "Make due dates mandatory for all tasks" },
  { name: "enable_time_tracking", label: "Enable time tracking", description: "Allow members to track time on work" },
  { name: "enable_email_notifications", label: "Enable email notifications", description: "Send email for important updates" },
  { name: "enable_timesheets", label: "Enable timesheets", description: "Allow members to submit timesheets" },
  { name: "allow_project_templates", label: "Allow project templates", description: "Let members create and use templates" },
  { name: "auto_archive_completed", label: "Auto-archive completed", description: "Archive completed projects after 30 days" },
  { name: "restrict_client_visibility", label: "Restrict client visibility", description: "Limit client access to assigned work only" },
];

export default async function GeneralSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const ws = ctx.workspace;
  const canEdit = hasPermission(ctx.role, "workspace.update");

  const [settings, members, integrations, auditLogs] = await Promise.all([
    getWorkspaceSettings(ws.id),
    getMembers(ws.id),
    listIntegrationCatalog(ws.id),
    listWorkspaceAuditLogs(ws.id, 5),
  ]);

  const connected = integrations.filter((i) => i.connection?.status === "connected").length;

  const checklist: ChecklistItem[] = [
    {
      title: "Set up workspace",
      description: "Name and industry configured",
      status: ws.name && ws.industry ? "completed" : "in_progress",
    },
    {
      title: "Add a description",
      description: "Tell people what this workspace is for",
      status: settings.description ? "completed" : "pending",
    },
    {
      title: "Invite team members",
      description: "Add teammates and assign roles",
      status: members.length > 1 ? "completed" : "pending",
    },
    {
      title: "Connect integrations",
      description: "Connect the tools you use",
      status: connected > 0 ? "completed" : "pending",
    },
  ];
  const setupPct = Math.round(
    (checklist.filter((c) => c.status === "completed").length / checklist.length) * 100
  );

  return (
    <DashboardShell
      title="General Settings"
      subtitle="Manage your workspace configuration and preferences."
    >
      <SettingsSubnav />

      <form
        action={async (fd) => {
          "use server";
          await updateWorkspaceGeneralSettings(fd);
        }}
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <fieldset disabled={!canEdit} className="min-w-0 space-y-5">
          {/* Workspace Information + Regional */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel
              title="Workspace Information"
              subtitle="Identity and description"
              action={<Building2 className="h-4 w-4 text-brand-muted" />}
            >
              <div className="space-y-4">
                <Field name="name" label="Workspace Name" defaultValue={ws.name} required />
                <TextArea
                  name="description"
                  label="Workspace Description"
                  defaultValue={settings.description ?? ""}
                  maxLength={240}
                  placeholder="What is this workspace for?"
                />
              </div>
            </Panel>

            <Panel
              title="Regional Settings"
              subtitle="Formatting and locale"
              action={<Globe className="h-4 w-4 text-brand-muted" />}
            >
              <div className="space-y-4">
                <Select name="timezone" label="Timezone" options={TIMEZONES} defaultValue={settings.timezone} />
                <Select name="currency" label="Default Currency" options={CURRENCIES} defaultValue={settings.currency} />
                <Select name="locale" label="Locale" options={LOCALES} defaultValue={settings.locale} />
                <Select name="date_format" label="Date Format" options={DATE_FORMATS} defaultValue={settings.date_format} />
              </div>
            </Panel>
          </div>

          {/* Business Hours */}
          <Panel
            title="Business Hours"
            subtitle="Used for scheduling, timesheets, and availability"
            action={<Clock className="h-4 w-4 text-brand-muted" />}
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Select name="work_week" label="Work Week" options={WORK_WEEKS} defaultValue={settings.work_week} />
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-brand-ink">Workday Start</label>
                <input type="time" name="workday_start" defaultValue={settings.workday_start} className="input" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-brand-ink">Workday End</label>
                <input type="time" name="workday_end" defaultValue={settings.workday_end} className="input" />
              </div>
              <Select name="time_format" label="Time Format" options={TIME_FORMATS} defaultValue={settings.time_format} />
              <Select name="week_starts_on" label="Week Starts On" options={WEEK_START} defaultValue={settings.week_starts_on} />
            </div>
          </Panel>

          {/* System Preferences */}
          <Panel
            title="System Preferences"
            subtitle="How your workspace operates"
            action={<SlidersHorizontal className="h-4 w-4 text-brand-muted" />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {SYSTEM_PREFS.map((p) => (
                <ToggleSwitch
                  key={p.name}
                  name={p.name}
                  defaultChecked={Boolean(settings[p.name as keyof typeof settings])}
                  label={p.label}
                  description={p.description}
                />
              ))}
            </div>
          </Panel>

          {canEdit ? (
            <div className="flex justify-end">
              <SubmitButton pendingLabel="Saving…">Save Changes</SubmitButton>
            </div>
          ) : null}
        </fieldset>

        {/* Right rail */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Panel title="Setup Status" subtitle="Workspace configuration progress">
            <div className="flex items-center gap-4">
              <ScoreRing value={setupPct} size="sm" />
              <p className="text-sm text-brand-muted">
                {setupPct >= 100
                  ? "All set — your workspace is fully configured."
                  : "Almost there! Complete the remaining steps."}
              </p>
            </div>
            <div className="mt-4 border-t border-brand-border pt-4">
              <SetupChecklist items={checklist} />
            </div>
          </Panel>

          <Panel title="Recent Changes" subtitle="Latest configuration activity">
            {auditLogs.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No changes yet"
                description="Configuration changes appear here."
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
      </form>
    </DashboardShell>
  );
}

function titleize(action: string): string {
  return action.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
