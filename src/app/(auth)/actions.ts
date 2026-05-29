"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { resolvePostAuthRedirect } from "@/lib/auth/post-auth";
import { sanitizeNextPath } from "@/lib/auth/redirect-safe";

/**
 * Resolves where to send a user immediately after a successful client-side
 * sign-in or signup. Runs on the server so it can read the freshly-set session
 * cookie and query workspace/onboarding state. Honors a safe `next` (e.g. an
 * invite link) ahead of the resolver. Returns `/login` if the session isn't
 * visible yet (caller should surface an error rather than loop).
 */
export async function resolvePostLoginRedirect(
  next?: string
): Promise<{ destination: string }> {
  try {
    const user = await getCurrentUser();
    if (!user) return { destination: "/login" };

    const safeNext = sanitizeNextPath(next);
    if (safeNext) return { destination: safeNext };

    const { destination } = await resolvePostAuthRedirect(user.id);
    return { destination };
  } catch {
    // Never let this server action reject — the client destructures its result.
    // /app self-resolves once the session is readable.
    return { destination: "/app" };
  }
}
