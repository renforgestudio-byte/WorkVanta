import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

export interface CurrentProfile {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  isSuperAdmin: boolean;
}

/**
 * Returns the authenticated Supabase user, or `null`. Never throws, never
 * redirects — use this for conditional logic. Validates the session against the
 * Supabase Auth server (getUser), not just the local cookie.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch {
    // Network/TLS failure reaching Supabase. Treat as "not authenticated"
    // rather than letting the rejection bubble into a server-action crash.
    return null;
  }
}

/**
 * Returns the current user's profile row, or `null`. The `profiles` row is
 * normally created by the `handle_new_user` DB trigger on signup. Never throws
 * or redirects.
 */
export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  if (!supabaseConfigured()) return null;
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id,email,full_name,avatar_url,is_super_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) return null;

    return {
      id: profile.id as string,
      email: (profile.email as string) ?? user.email ?? "",
      fullName: (profile.full_name as string | null) ?? null,
      avatarUrl: (profile.avatar_url as string | null) ?? null,
      isSuperAdmin: Boolean(profile.is_super_admin),
    };
  } catch {
    return null;
  }
}

/**
 * SSR page guard: requires an authenticated session. Redirects to /login
 * (preserving a sanitized `next`) when there is none, or /setup-required when
 * Supabase is not configured. Returns the user on success.
 */
export async function requireAuth(nextPath?: string): Promise<User> {
  if (!supabaseConfigured()) redirect("/setup-required");
  const user = await getCurrentUser();
  if (!user) {
    const suffix = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${suffix}`);
  }
  return user;
}
