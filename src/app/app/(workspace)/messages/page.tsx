import { MessagesWorkspace } from "@/components/messaging/messages-workspace";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";

export default function MessagesPage() {
  return (
    <DashboardShell title="Messages" subtitle="Shared inbox and channels">
      <MessagesWorkspace view="inbox" />
    </DashboardShell>
  );
}
