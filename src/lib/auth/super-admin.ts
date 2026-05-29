import "server-only";
import { redirect } from "next/navigation";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { env, isSuperAdminConfigured } from "@/lib/env";

export interface SuperAdminContext {
  user: {
    id: string;
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
}

/**
 * SSR guard for /admin routes.
 *
 * Two-factor check:
 *   1. `SUPER_ADMIN_EMAIL` env var is set and matches the authenticated user's email.
 *   2. `profiles.is_super_admin = true` for that user (DB flag).
 *
 * If env is unset, redirects to /setup-required.
 * If the user fails either check, redirects to /app (silent — no information leak).
 * If the user matches the env but has not yet been seeded in the DB, calls
 * `seed_super_admin()` via the service-role client to elevate them once.
 */
export async function requireSuperAdmin(): Promise<SuperAdminContext> {
  if (!supabaseConfigured()) redirect("/setup-required");
  if (!isSuperAdminConfigured()) redirect("/setup-required?need=super_admin");

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createServerClient();
  const expectedEmail = env.superAdminEmail.trim().toLowerCase();
  const actualEmail = (user.email ?? "").trim().toLowerCase();

  if (!actualEmail || actualEmail !== expectedEmail) {
    redirect("/app");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,avatar_url,is_super_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect("/app");

  // First-run elevation: env matches but DB flag not set yet. Call the
  // security-definer function via the service role to flip the flag once.
  if (!profile.is_super_admin) {
    try {
      const admin = createAdminClient();
      const { error: rpcError } = await admin.rpc("seed_super_admin", {
        target_email: expectedEmail,
      });
      if (rpcError) throw rpcError;
    } catch {
      // Either SUPABASE_SERVICE_ROLE_KEY is missing, or seed RPC refused
      // (e.g. another super admin already exists). Surface as setup-required.
      redirect("/setup-required?need=service_role");
    }

    const { data: refreshed } = await supabase
      .from("profiles")
      .select("is_super_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!refreshed?.is_super_admin) redirect("/app");
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName: (profile.full_name as string | null) ?? null,
      avatarUrl: (profile.avatar_url as string | null) ?? null,
    },
  };
}

/**
 * Server-action variant of `requireSuperAdmin()`. Throws PermissionError
 * instead of redirecting — server actions can't `redirect()` mid-mutation.
 * Use at the start of every /admin/* server action.
 */
export async function assertSuperAdmin(): Promise<SuperAdminContext> {
  if (!supabaseConfigured()) {
    throw new SuperAdminError("Supabase not configured.");
  }
  if (!isSuperAdminConfigured()) {
    throw new SuperAdminError("SUPER_ADMIN_EMAIL not configured.");
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new SuperAdminError("Not signed in.");

  const expectedEmail = env.superAdminEmail.trim().toLowerCase();
  const actualEmail = (user.email ?? "").trim().toLowerCase();

  if (!actualEmail || actualEmail !== expectedEmail) {
    throw new SuperAdminError("Not authorized.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,avatar_url,is_super_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    throw new SuperAdminError("Super admin flag not set.");
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName: (profile.full_name as string | null) ?? null,
      avatarUrl: (profile.avatar_url as string | null) ?? null,
    },
  };
}

export class SuperAdminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SuperAdminError";
  }
}

/**
 * Non-throwing check for use in conditional UI (e.g. showing an "Admin" link
 * in a topbar). Does NOT elevate; if the user matches env but hasn't been
 * seeded yet they will be reported as `false` until they hit /admin once.
 */
export async function isCurrentUserSuperAdmin(): Promise<boolean> {
  if (!supabaseConfigured() || !isSuperAdminConfigured()) return false;

  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) return false;
    if (
      user.email.trim().toLowerCase() !==
      env.superAdminEmail.trim().toLowerCase()
    ) {
      return false;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_super_admin")
      .eq("id", user.id)
      .maybeSingle();

    return Boolean(profile?.is_super_admin);
  } catch {
    // Conditional-UI helper — never throw into a render. Network failure ⇒ false.
    return false;
  }
}
