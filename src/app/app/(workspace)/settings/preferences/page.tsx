import Link from "next/link";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { NotificationPreferencesPanel } from "@/components/shared/notification-preferences-panel";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export const metadata = { title: "Preferences" };

export default async function PreferencesPage() {
  await requireWorkspaceContext();

  return (
    <DashboardShell title="Preferences" subtitle="Your personal notification and display settings.">
      <SettingsSubnav />

      <div className="max-w-3xl space-y-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-brand-deep">Display</h3>
          <p className="mt-1 text-sm text-brand-muted">
            Table density and column preferences are saved per-table as you use
            them — adjust them from any data table&apos;s column menu. A global
            theme switcher arrives in a later phase.
          </p>
        </div>

        <NotificationPreferencesPanel />

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-brand-deep">Notifications inbox</h3>
          <p className="mt-1 text-sm text-brand-muted">
            Review all your notifications and mark them read.
          </p>
          <Link href="/app/notifications" className="btn-secondary mt-3 h-9 px-3 text-sm">
            Open notifications
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
