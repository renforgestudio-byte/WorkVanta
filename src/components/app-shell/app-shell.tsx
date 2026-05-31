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
import { getUserPreferences } from "@/lib/services/preferences";
import { ThemeController } from "./theme-controller";
import type { Workspace } from "@/lib/supabase/types";

interface AppShellProps {
  context: WorkspaceContext;
  children: ReactNode;
}

export async function AppShell({ context, children }: AppShellProps) {
  const [workspaces, notificationsData, isSuperAdmin, workspaceScore, prefs] =
    await Promise.all([
      listUserWorkspaces(context.user.id),
      fetchRecentNotifications(context.user.id),
      isCurrentUserSuperAdmin(),
      computeWorkspaceScore(context.workspace),
      getUserPreferences(context.user.id),
    ]);

  const { notifications, unreadCount } = notificationsData;

  return (
    <div
      id="app-root"
      className="flex min-h-screen bg-brand-background text-brand-ink"
      data-theme={prefs.theme === "dark" ? "dark" : undefined}
      data-reduce-motion={prefs.reduced_motion ? "true" : undefined}
      data-high-contrast={prefs.high_contrast ? "true" : undefined}
    >
      <ThemeController theme={prefs.theme} />
      <a href="#workspace-main" className="skip-link">
        Skip to workspace
      </a>
      <Sidebar
        workspace={context.workspace}
        workspaces={workspaces}
        user={context.user}
        workspaceScore={workspaceScore}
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
              workspaceScore={workspaceScore}
            />
          }
        />
        <main
          id="workspace-main"
          aria-label="Workspace content"
          className="flex-1 bg-[linear-gradient(180deg,rgb(var(--background))_0%,rgb(var(--surface))_34%,rgb(var(--background))_100%)] px-4 py-5 md:px-6 md:py-7 xl:px-8"
        >
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
      <CommandPalette shortcutsEnabled={prefs.keyboard_shortcuts} />
      <AiLimitReachedModal />
    </div>
  );
}

/**
 * Computes a 0–100 workspace setup score from metadata already in the
 * workspace row (no extra DB round-trips). Supplemented with a quick
 * contacts count when Supabase is configured.
 */
async function computeWorkspaceScore(workspace: Workspace): Promise<number> {
  // Setup completeness (metadata-based, always fast)
  let score = 0;
  if (workspace.name) score += 15;
  if (workspace.logo_url) score += 20;
  if (workspace.brand_color) score += 15;
  if (workspace.industry) score += 15;
  // @ts-expect-error — description field may exist depending on migration version
  if (workspace.description) score += 10;

  // Contact engagement (single lightweight COUNT, runs in parallel with others)
  if (supabaseConfigured()) {
    try {
      const supabase = await createServerClient();
      const { count } = await supabase
        .from("contacts")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspace.id);

      const contacts = count ?? 0;
      // Up to 25 points: each 5 contacts = 5 pts, capped at 25
      score += Math.min(25, Math.floor(contacts / 5) * 5);
    } catch {
      // non-fatal — score stays at setup-only value
    }
  }

  return Math.min(100, score);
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

  const notifications = (recent.data ?? []) as unknown as NotificationItem[];
  const unreadCount = unread.count ?? 0;

  return { notifications, unreadCount };
}
