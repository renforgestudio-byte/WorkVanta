import {
  AtSign,
  CheckSquare,
  Users,
  ClipboardCheck,
  CreditCard,
  ShieldAlert,
  Mail,
  Bell,
  Smartphone,
  Moon,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Panel } from "@/components/ui/panel";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getUserPreferences } from "@/lib/services/preferences";
import { updateNotificationPreferences } from "@/app/actions/settings";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  channelFieldName,
  resolveChannels,
  type NotificationChannel,
} from "@/lib/notification-categories";

export const metadata = { title: "Notification Preferences" };

const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  email: "Email",
  inapp: "In-App",
  sms: "SMS",
};

const CATEGORY_ICON: Record<string, ReactNode> = {
  mentions: <AtSign className="h-4 w-4" />,
  tasks: <CheckSquare className="h-4 w-4" />,
  crm: <Users className="h-4 w-4" />,
  approvals: <ClipboardCheck className="h-4 w-4" />,
  billing: <CreditCard className="h-4 w-4" />,
  security: <ShieldAlert className="h-4 w-4" />,
};

export default async function NotificationPreferencesPage() {
  const ctx = await requireWorkspaceContext();
  const prefs = await getUserPreferences(ctx.user.id);

  // Real per-channel enablement counts across categories
  const channelTotals = NOTIFICATION_CHANNELS.map((ch) => ({
    channel: ch,
    on: NOTIFICATION_CATEGORIES.filter(
      (cat) => resolveChannels(cat, prefs.notification_channels)[ch]
    ).length,
    total: NOTIFICATION_CATEGORIES.length,
  }));

  return (
    <DashboardShell
      title="Notification Preferences"
      subtitle="Manage how and when you receive notifications across WorkVanta."
    >
      <SettingsSubnav />

      <form
        action={async (fd) => {
          "use server";
          await updateNotificationPreferences(fd);
        }}
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        {/* Main */}
        <div className="space-y-5">
          {/* Category matrix */}
          <Panel
            title="Notification Categories"
            subtitle="Choose which notifications you receive and how"
            noPadding
          >
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                {/* Header */}
                <div className="grid grid-cols-[1fr_repeat(3,84px)] items-center gap-2 border-b border-brand-border bg-brand-subtle/70 px-5 py-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                    Category
                  </span>
                  {NOTIFICATION_CHANNELS.map((ch) => (
                    <span
                      key={ch}
                      className="text-center text-[11px] font-semibold uppercase tracking-wide text-brand-muted"
                    >
                      {CHANNEL_LABEL[ch]}
                    </span>
                  ))}
                </div>

                {/* Rows */}
                <div className="divide-y divide-brand-border/60 px-5">
                  {NOTIFICATION_CATEGORIES.map((cat) => {
                    const channels = resolveChannels(cat, prefs.notification_channels);
                    return (
                      <div
                        key={cat.key}
                        className="grid grid-cols-[1fr_repeat(3,84px)] items-center gap-2 py-3.5"
                      >
                        <div className="flex items-start gap-3 pr-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            {CATEGORY_ICON[cat.key]}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-brand-deep">
                              {cat.label}
                            </div>
                            <div className="text-xs text-brand-muted">
                              {cat.description}
                            </div>
                          </div>
                        </div>
                        {NOTIFICATION_CHANNELS.map((ch) => (
                          <div key={ch} className="flex justify-center">
                            <ToggleSwitch
                              name={channelFieldName(cat.key, ch)}
                              defaultChecked={channels[ch]}
                            />
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Panel>

          {/* Master channels + digest */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Channels" subtitle="Master switches for each delivery method">
              <div className="space-y-4">
                <ToggleSwitch
                  name="email_notifications"
                  defaultChecked={prefs.email_notifications}
                  label="Email"
                  description="Deliver notifications to your inbox"
                  icon={<Mail className="h-4 w-4" />}
                  iconBg="bg-blue-50 text-blue-600"
                />
                <ToggleSwitch
                  name="inapp_notifications"
                  defaultChecked={prefs.inapp_notifications}
                  label="In-App"
                  description="Show notifications inside WorkVanta"
                  icon={<Bell className="h-4 w-4" />}
                  iconBg="bg-violet-50 text-violet-600"
                />
                <ToggleSwitch
                  name="sms_notifications"
                  defaultChecked={prefs.sms_notifications}
                  label="SMS"
                  description="Critical alerts by text message"
                  icon={<Smartphone className="h-4 w-4" />}
                  iconBg="bg-teal-50 text-teal-600"
                />
              </div>
            </Panel>

            <Panel title="Digest" subtitle="How often summary emails are sent">
              <fieldset className="space-y-2">
                {[
                  { value: "instant", label: "Instant", description: "As they happen" },
                  { value: "daily", label: "Daily Digest", description: "Once per day" },
                  { value: "weekly", label: "Weekly Digest", description: "Once per week" },
                ].map((d) => (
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

        {/* Right rail */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Panel title="Channel Summary" subtitle="Categories enabled per channel">
            <div className="space-y-4">
              {channelTotals.map(({ channel, on, total }) => {
                const pct = Math.round((on / total) * 100);
                const masterOn =
                  channel === "email"
                    ? prefs.email_notifications
                    : channel === "inapp"
                    ? prefs.inapp_notifications
                    : prefs.sms_notifications;
                return (
                  <div key={channel}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-brand-deep">
                        {CHANNEL_LABEL[channel]}
                      </span>
                      <span className="text-xs text-brand-muted">
                        {masterOn ? `${on} of ${total}` : "Off"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${masterOn ? "bg-brand-blue" : "bg-slate-300"}`}
                        style={{ width: `${masterOn ? pct : 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 border-t border-brand-border pt-4">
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
