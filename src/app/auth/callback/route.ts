import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { sanitizeNextPath } from "@/lib/auth/redirect-safe";
import { resolvePostAuthRedirect } from "@/lib/auth/post-auth";

/**
 * Supabase auth callback. Handles the PKCE/code exchange for email
 * confirmation, magic links, and OAuth. It NEVER renders the dashboard — it
 * only exchanges the session and redirects into the post-auth resolver (or a
 * safe, explicit `next`, e.g. an invite link).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeNextPath(searchParams.get("next"));
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`);
  }

  if (providerError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(providerError)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Missing auth code.")}`
    );
  }

  let userId: string | null = null;
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(
          error?.message ?? "Could not complete sign-in."
        )}`
      );
    }
    userId = data.user.id;
  } catch {
    // Network/TLS failure reaching Supabase during the exchange.
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Could not reach the authentication server. Please try again."
      )}`
    );
  }

  // Honor an explicit, validated internal destination (e.g. /invite/[token])
  // over the resolver. Otherwise route by profile/workspace/onboarding state.
  if (next) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const { destination } = await resolvePostAuthRedirect(userId);
  return NextResponse.redirect(`${origin}${destination}`);
}
