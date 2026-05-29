import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { MobileSidebar } from "./mobile-sidebar";
import { Topbar } from "./topbar";
import { listUserWorkspaces, type WorkspaceContext } from "@/lib/workspace-context";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { isCurrentUserSuperAdmin } from "@/lib/auth/super-admin";
import { markAllNotificationsRead } from "@/app/actions/notifications";
import type { NotificationItem } from "./notification-center";
import { CommandPalette } from "@/components/shared/command-palette";
import { AiLimitReachedModal } from "@/components/ai/ai-limit-reached-modal";

interface AppShellProps {
  context: WorkspaceContext;
  children: ReactNode;
}

export async function AppShell({ context, children }: AppShellProps) {
  const [workspaces, notificationsData, isSuperAdmin] = await Promise.all([
    listUserWorkspaces(context.user.id),
    fetchRecentNotifications(context.user.id),
    isCurrentUserSuperAdmin(),
  ]);

  const { notifications, unreadCount } = notificationsData;

  return (
    <div className="flex min-h-screen bg-brand-background text-brand-ink">
      <a href="#workspace-main" className="skip-link">
        Skip to workspace
      </a>
      <Sidebar
        workspace={context.workspace}
        workspaces={workspaces}
        user={context.user}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          workspaceName={context.workspace.name}
          workspaceLogoUrl={context.workspace.logo_url}
          workspaceIndustry={context.workspace.industry}
          user={context.user}
          userRole={context.role}
          notifications={notifications}
          unreadCount={unreadCount}
          isSuperAdmin={isSuperAdmin}
          markAllReadAction={markAllNotificationsRead}
          leading={
            <MobileSidebar
              workspace={context.workspace}
              workspaces={workspaces}
              user={context.user}
            />
          }
        />
        <main
          id="workspace-main"
          aria-label="Workspace content"
          className="flex-1 bg-[linear-gradient(180deg,#F8FAFC_0%,#FFFFFF_34%,#F8FAFC_100%)] px-4 py-5 md:px-6 md:py-7 xl:px-8"
        >
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
      <CommandPalette />
      <AiLimitReachedModal />
    </div>
  );
}

async function fetchRecentNotifications(userId: string): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  if (!supabaseConfigured()) {
    return { notifications: [], unreadCount: 0 };
  }
  const supabase = await createServerClient();

  const [recent, unread] = await Promise.all([
    supabase
      .from("notifications")
      .select(
        "id, title, body, link_url, category, priority, read_at, created_at"
      )
      .eq("recipient_id", userId)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null)
      .is("archived_at", null),
  ]);

  const notifications = ((recent.data ?? []) as unknown as NotificationItem[]) ?? [];
  const unreadCount = unread.count ?? 0;

  return { notifications, unreadCount };
}
