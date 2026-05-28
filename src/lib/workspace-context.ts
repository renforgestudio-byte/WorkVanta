import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import type { Workspace, WorkspaceRole } from "@/lib/supabase/types";

export const ACTIVE_WORKSPACE_COOKIE = "wv_workspace";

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
 * SSR helper — validates session and active workspace on the server.
 * Active workspace is sticky via the `wv_workspace` cookie; falls back to the
 * user's first membership when the cookie is missing or no longer valid.
 */
export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  if (!supabaseConfigured()) {
    redirect("/setup-required");
  }

  const supabase = await createServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select(
      "role, workspace:workspaces (id,name,slug,industry,owner_id,logo_url,brand_color,created_at,updated_at)"
    )
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true });

  const rows = (memberships ?? []) as MembershipRow[];
  if (rows.length === 0) {
    redirect("/app/onboarding");
  }

  const cookieStore = await cookies();
  const cookieWs = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;

  let selected: MembershipRow | undefined;
  if (cookieWs) {
    selected = rows.find((r) => {
      const w = pickWorkspace(r.workspace);
      return w?.id === cookieWs;
    });
  }
  if (!selected) selected = rows[0];

  const workspace = pickWorkspace(selected.workspace);
  if (!workspace) {
    redirect("/app/onboarding");
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName: profile?.full_name ?? null,
      avatarUrl: profile?.avatar_url ?? null,
    },
    workspace: workspace as Workspace,
    role: selected.role as WorkspaceRole,
  };
}

export async function listUserWorkspaces(userId: string): Promise<Workspace[]> {
  if (!supabaseConfigured()) return [];
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("workspace_members")
    .select(
      "workspace:workspaces (id,name,slug,industry,owner_id,logo_url,brand_color,created_at,updated_at)"
    )
    .eq("user_id", userId)
    .order("joined_at", { ascending: true });

  if (!data) return [];
  return data
    .map((row) =>
      Array.isArray(row.workspace) ? row.workspace[0] : row.workspace
    )
    .filter(Boolean) as Workspace[];
}
