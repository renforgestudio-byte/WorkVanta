import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { getCurrentUser, getCurrentProfile } from "@/lib/auth/session";
import type { Workspace, WorkspaceRole } from "@/lib/supabase/types";

export const ACTIVE_WORKSPACE_COOKIE = "wv_workspace";

export const ACTIVE_WORKSPACE_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

const WORKSPACE_SELECT =
  "id,name,slug,industry,owner_id,logo_url,brand_color,created_at,updated_at";

export interface WorkspaceContext {
  user: {
    id: string;
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  workspace: Workspace;
  role: WorkspaceRole;
}

export interface WorkspaceMembership {
  workspace: Workspace;
  role: WorkspaceRole;
}

interface MembershipRow {
  role: string;
  workspace:
    | (Workspace & { id: string })
    | (Workspace & { id: string })[]
    | null;
}

function pickWorkspace<T extends { id: string }>(row: T | T[] | null): T | null {
  if (!row) return null;
  if (Array.isArray(row)) return row[0] ?? null;
  return row;
}

/**
 * All workspaces the user belongs to, paired with their role in each. Ordered by
 * join date (oldest first). Returns `[]` when unconfigured or no memberships.
 */
export async function getUserWorkspaceMemberships(
  userId: string
): Promise<WorkspaceMembership[]> {
  if (!supabaseConfigured()) return [];
  try {
    const supabase = await createServerClient();
    const { data } = await supabase
      .from("workspace_members")
      .select(`role, workspace:workspaces (${WORKSPACE_SELECT})`)
      .eq("user_id", userId)
      .order("joined_at", { ascending: true });

    const rows = (data ?? []) as MembershipRow[];
    return rows
      .map((row) => {
        const workspace = pickWorkspace(row.workspace);
        return workspace
          ? { workspace: workspace as Workspace, role: row.role as WorkspaceRole }
          : null;
      })
      .filter((m): m is WorkspaceMembership => m !== null);
  } catch {
    // Network/TLS failure reaching Supabase — surface as "no memberships"
    // so callers degrade gracefully instead of throwing.
    return [];
  }
}

/**
 * Resolves the user's active workspace membership without redirecting. Active
 * workspace is sticky via the `wv_workspace` cookie; falls back to the first
 * (oldest) membership when the cookie is missing or no longer valid. Returns
 * `null` when the user has no memberships.
 */
export async function getActiveWorkspace(
  userId: string
): Promise<WorkspaceMembership | null> {
  const memberships = await getUserWorkspaceMemberships(userId);
  if (memberships.length === 0) return null;

  const cookieStore = await cookies();
  const cookieWs = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;
  if (cookieWs) {
    const match = memberships.find((m) => m.workspace.id === cookieWs);
    if (match) return match;
  }
  return memberships[0];
}

/**
 * Persists the active workspace selection. Validation that the user is actually
 * a member must happen at the call site (see switchWorkspaceAction).
 */
export async function setActiveWorkspaceCookie(
  workspaceId: string
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(
    ACTIVE_WORKSPACE_COOKIE,
    workspaceId,
    ACTIVE_WORKSPACE_COOKIE_OPTIONS
  );
}

/**
 * SSR guard for every workspace-scoped route. Validates session, profile, and
 * an active workspace membership, then returns the resolved context. On
 * failure it redirects rather than throwing:
 *   - unconfigured  → /setup-required
 *   - no session    → /login
 *   - no workspace  → /admin for super admins (never forced into tenant
 *                     onboarding), /app/onboarding for everyone else
 */
export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  if (!supabaseConfigured()) {
    redirect("/setup-required");
  }

  // getCurrentUser/getCurrentProfile/getActiveWorkspace all return null/[] on a
  // network/TLS failure rather than throwing, so a Supabase outage degrades to a
  // clean /login redirect instead of an unhandled server-render crash.
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const profile = await getCurrentProfile();
  const active = await getActiveWorkspace(user.id);
  if (!active) {
    // No tenant membership. Super admins operate the platform and must never be
    // funneled into the tenant onboarding flow.
    if (profile?.isSuperAdmin) {
      redirect("/admin");
    }
    redirect("/app/onboarding");
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName: profile?.fullName ?? null,
      avatarUrl: profile?.avatarUrl ?? null,
    },
    workspace: active.workspace,
    role: active.role,
  };
}

/**
 * Convenience wrapper returning just the workspaces (no role). Kept for callers
 * that don't need the role (e.g. the onboarding gate, workspace switcher list).
 */
export async function listUserWorkspaces(userId: string): Promise<Workspace[]> {
  const memberships = await getUserWorkspaceMemberships(userId);
  return memberships.map((m) => m.workspace);
}
