import { Bell } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import {
  NotificationItem,
  type NotificationRow,
} from "@/components/shared/notification-item";
import { NotificationPreferencesPanel } from "@/components/shared/notification-preferences-panel";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listNotifications } from "@/lib/services";
import { markAllNotificationsRead } from "@/app/actions/notifications";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listNotifications(ctx.user.id, {
    limit: 100,
  })) as NotificationRow[];
  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread`}
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsRead}>
              <button type="submit" className="btn-secondary h-9 px-3 text-sm">
                Mark all read
              </button>
            </form>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="border-b border-brand-border px-5 py-3 text-sm font-semibold text-brand-deep">
            Inbox
          </div>
          {rows.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="You're all caught up"
              description="Notifications about mentions, assignments, approvals, and system events will appear here."
            />
          ) : (
            <ul className="divide-y divide-brand-border p-2">
              {rows.map((n) => (
                <li key={n.id}>
                  <NotificationItem notification={n} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <NotificationPreferencesPanel />
        </div>
      </div>
    </div>
  );
}
