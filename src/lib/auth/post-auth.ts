import "server-only";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  getUserWorkspaceMemberships,
} from "@/lib/workspace-context";
import { supabaseConfigured } from "@/lib/supabase/server";

export type PostAuthReason =
  | "no_profile"
  | "no_workspace"
  | "onboarding_incomplete"
  | "dashboard_ready"
  | "super_admin"
  | "invite_pending";

export interface PostAuthRedirect {
  destination: string;
  reason: PostAuthReason;
}

export interface OnboardingStatus {
  complete: boolean;
  hasWorkspace: boolean;
  /** Route the user should land on to (continue) onboarding. */
  nextStep: string;
}

/**
 * Derives onboarding completeness for a user.
 *
 * The current onboarding is a single step that, on submit, creates the
 * workspace + business profile + default pipeline and the owner membership in
 * one transaction. So "onboarding complete" is equivalent to "has at least one
 * workspace membership". `nextStep` is returned as a route so this can grow into
 * a multi-step resumable flow later without changing the resolver's contract.
 */
export async function getOnboardingStatus(
  userId: string
): Promise<OnboardingStatus> {
  const memberships = await getUserWorkspaceMemberships(userId);
  const hasWorkspace = memberships.length > 0;
  return {
    complete: hasWorkspace,
    hasWorkspace,
    nextStep: hasWorkspace ? "/app" : "/app/onboarding",
  };
}

/**
 * THE single source of truth for where a user goes after authenticating.
 *
 * Decision order:
 *   1. Super admin with no tenant workspace → /admin (never forced into tenant
 *      onboarding). A super admin who also owns a workspace falls through and is
 *      treated as a normal user (lands on their dashboard).
 *   2. No profile row → onboarding (which upserts the profile). Rare; the
 *      handle_new_user trigger normally creates it on signup.
 *   3. No workspace membership → onboarding.
 *   4. Onboarding incomplete → resume step.
 *   5. Otherwise → dashboard.
 *
 * This function NEVER trusts a caller-supplied destination. Callers that want to
 * honor a `next` query param (e.g. invite links) must sanitize and apply it
 * themselves before falling back to this resolver — see sanitizeNextPath.
 */
export async function resolvePostAuthRedirect(
  userId: string
): Promise<PostAuthRedirect> {
  if (!supabaseConfigured()) {
    return { destination: "/setup-required", reason: "no_profile" };
  }

  const profile = await getCurrentProfile();
  const memberships = await getUserWorkspaceMemberships(userId);
  const hasWorkspace = memberships.length > 0;

  if (profile?.isSuperAdmin && !hasWorkspace) {
    return { destination: "/admin", reason: "super_admin" };
  }

  if (!profile) {
    return { destination: "/app/onboarding", reason: "no_profile" };
  }

  if (!hasWorkspace) {
    return { destination: "/app/onboarding", reason: "no_workspace" };
  }

  const onboarding = await getOnboardingStatus(userId);
  if (!onboarding.complete) {
    return { destination: onboarding.nextStep, reason: "onboarding_incomplete" };
  }

  return { destination: "/app", reason: "dashboard_ready" };
}
