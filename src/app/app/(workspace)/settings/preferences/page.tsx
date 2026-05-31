import {
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  Megaphone,
  Eye,
  Activity,
  Accessibility,
  Keyboard,
  Contrast,
  Sparkles,
  Moon,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getUserPreferences } from "@/lib/services/preferences";
import { updateUserPreferences } from "@/app/actions/settings";

export const metadata = { title: "Preferences" };

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];
const VIEWS = [
  { value: "list", label: "List View" },
  { value: "board", label: "Board View" },
];
const DASHBOARDS = [
  { value: "dashboard", label: "Workspace Dashboard" },
  { value: "tasks", label: "My Tasks" },
  { value: "crm", label: "CRM" },
];
const PER_PAGE = [
  { value: "10", label: "10 per page" },
  { value: "15", label: "15 per page" },
  { value: "25", label: "25 per page" },
  { value: "50", label: "50 per page" },
  { value: "100", label: "100 per page" },
];
const DATE_FORMATS = [
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
];
const DIGESTS = [
  { value: "instant", label: "Instant", description: "Receive notifications as they happen" },
  { value: "daily", label: "Daily Digest", description: "A summary once per day" },
  { value: "weekly", label: "Weekly Digest", description: "A summary once per week" },
];

export default async function PreferencesPage() {
  const ctx = await requireWorkspaceContext();
  const prefs = await getUserPreferences(ctx.user.id);

  const summary = [
    { label: "Theme", value: cap(prefs.theme) },
    { label: "Email Notifications", value: prefs.email_notifications ? "On" : "Off" },
    { label: "Default Dashboard", value: labelOf(DASHBOARDS, prefs.default_dashboard) },
    { label: "Default View", value: labelOf(VIEWS, prefs.default_view) },
    { label: "Items Per Page", value: String(prefs.items_per_page) },
    { label: "Date Format", value: prefs.date_format },
    { label: "Digest", value: cap(prefs.notification_digest) },
    { label: "Keyboard Shortcuts", value: prefs.keyboard_shortcuts ? "Enabled" : "Disabled" },
  ];

  return (
    <DashboardShell
      title="Preferences"
      subtitle="Customize your experience and manage your personal settings."
    >
      <SettingsSubnav />

      <form
        action={async (fd) => {
          "use server";
          await updateUserPreferences(fd);
        }}
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        {/* Main */}
        <div className="space-y-5">
          {/* Appearance */}
          <Panel title="Appearance" subtitle="Choose how WorkVanta looks for you">
            <Select
              name="theme"
              label="Theme Mode"
              options={THEMES}
              defaultValue={prefs.theme}
            />
          </Panel>

          {/* Notifications + Workspace defaults */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Notifications" subtitle="Control how you receive notifications">
              <div className="space-y-4">
                <ToggleSwitch
                  name="email_notifications"
                  defaultChecked={prefs.email_notifications}
                  label="Email Notifications"
                  description="Updates about tasks, projects, and activity"
                  icon={<Mail className="h-4 w-4" />}
                  iconBg="bg-blue-50 text-blue-600"
                />
                <ToggleSwitch
                  name="inapp_notifications"
                  defaultChecked={prefs.inapp_notifications}
                  label="In-App Notifications"
                  description="Show notifications inside WorkVanta"
                  icon={<Bell className="h-4 w-4" />}
                  iconBg="bg-violet-50 text-violet-600"
                />
                <ToggleSwitch
                  name="sms_notifications"
                  defaultChecked={prefs.sms_notifications}
                  label="SMS Notifications"
                  description="Critical alerts by text message"
                  icon={<Smartphone className="h-4 w-4" />}
                  iconBg="bg-teal-50 text-teal-600"
                />
                <ToggleSwitch
                  name="marketing_emails"
                  defaultChecked={prefs.marketing_emails}
                  label="Marketing & Updates"
                  description="Product updates, tips, and promotional emails"
                  icon={<Megaphone className="h-4 w-4" />}
                  iconBg="bg-amber-50 text-amber-600"
                />
              </div>
            </Panel>

            <Panel title="Workspace Defaults" subtitle="Set your landing and view defaults">
              <div className="space-y-4">
                <Select
                  name="default_dashboard"
                  label="Default Dashboard"
                  options={DASHBOARDS}
                  defaultValue={prefs.default_dashboard}
                />
                <Select
                  name="default_view"
                  label="Default View"
                  options={VIEWS}
                  defaultValue={prefs.default_view}
                />
                <Select
                  name="items_per_page"
                  label="Items Per Page"
                  options={PER_PAGE}
                  defaultValue={String(prefs.items_per_page)}
                />
                <Select
                  name="date_format"
                  label="Date Format"
                  options={DATE_FORMATS}
                  defaultValue={prefs.date_format}
                />
              </div>
            </Panel>
          </div>

          {/* Notification digest */}
          <Panel title="Notification Digest" subtitle="How often you receive summary emails">
            <fieldset className="space-y-2">
              {DIGESTS.map((d) => (
                <label
                  key={d.value}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-brand-border p-3 transition-colors hover:bg-brand-subtle has-[:checked]:border-brand-blue/40 has-[:checked]:bg-brand-blue/5"
                >
                  <input
                    type="radio"
                    name="notification_digest"
                    value={d.value}
                    defaultChecked={prefs.notification_digest === d.value}
                    className="mt-0.5 h-4 w-4"
                  />
                  <div>
                    <div className="text-sm font-medium text-brand-deep">{d.label}</div>
                    <div className="text-xs text-brand-muted">{d.description}</div>
                  </div>
                </label>
              ))}
            </fieldset>
          </Panel>

          {/* Accessibility + Privacy */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Accessibility" subtitle="Make WorkVanta easier to use">
              <div className="space-y-4">
                <ToggleSwitch
                  name="reduced_motion"
                  defaultChecked={prefs.reduced_motion}
                  label="Reduced Motion"
                  description="Reduce animations throughout the app"
                  icon={<Accessibility className="h-4 w-4" />}
                  iconBg="bg-violet-50 text-violet-600"
                />
                <ToggleSwitch
                  name="high_contrast"
                  defaultChecked={prefs.high_contrast}
                  label="High Contrast"
                  description="Increase contrast for better visibility"
                  icon={<Contrast className="h-4 w-4" />}
                  iconBg="bg-slate-100 text-slate-600"
                />
                <ToggleSwitch
                  name="keyboard_shortcuts"
                  defaultChecked={prefs.keyboard_shortcuts}
                  label="Keyboard Shortcuts"
                  description="Enable shortcuts for quicker navigation"
                  icon={<Keyboard className="h-4 w-4" />}
                  iconBg="bg-blue-50 text-blue-600"
                />
              </div>
            </Panel>

            <Panel title="Privacy & Data" subtitle="Control your visibility">
              <div className="space-y-4">
                <ToggleSwitch
                  name="show_online_status"
                  defaultChecked={prefs.show_online_status}
                  label="Show Online Status"
                  description="Let others see when you're online"
                  icon={<Eye className="h-4 w-4" />}
                  iconBg="bg-emerald-50 text-emerald-600"
                />
                <ToggleSwitch
                  name="activity_visibility"
                  defaultChecked={prefs.activity_visibility}
                  label="Activity Visibility"
                  description="Show your activity in team feeds"
                  icon={<Activity className="h-4 w-4" />}
                  iconBg="bg-amber-50 text-amber-600"
                />
              </div>
            </Panel>
          </div>

          {/* Quiet hours */}
          <Panel title="Quiet Hours" subtitle="Pause non-urgent notifications during set hours">
            <div className="space-y-4">
              <ToggleSwitch
                name="quiet_hours_enabled"
                defaultChecked={prefs.quiet_hours_enabled}
                label="Enable Quiet Hours"
                description="Mute notifications between the times below"
                icon={<Moon className="h-4 w-4" />}
                iconBg="bg-indigo-50 text-indigo-600"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-brand-ink">Start Time</label>
                  <input
                    type="time"
                    name="quiet_hours_start"
                    defaultValue={prefs.quiet_hours_start ?? "22:00"}
                    className="input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-brand-ink">End Time</label>
                  <input
                    type="time"
                    name="quiet_hours_end"
                    defaultValue={prefs.quiet_hours_end ?? "07:00"}
                    className="input"
                  />
                </div>
              </div>
            </div>
          </Panel>
        </div>

        {/* Right rail — summary + save */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Panel
            title="Your Preferences"
            subtitle="Current settings overview"
            action={<Sparkles className="h-4 w-4 text-brand-muted" />}
          >
            <dl className="divide-y divide-brand-border/60">
              {summary.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-sm text-brand-muted">{s.label}</dt>
                  <dd className="text-sm font-semibold text-brand-deep">{s.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-brand-border pt-4">
              <SubmitButton pendingLabel="Saving…" className="w-full justify-center">
                Save Preferences
              </SubmitButton>
            </div>
          </Panel>
        </div>
      </form>
    </DashboardShell>
  );
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function labelOf(options: { value: string; label: string }[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
