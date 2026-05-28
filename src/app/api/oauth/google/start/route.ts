import { NextResponse, type NextRequest } from "next/server";
import { env, isGoogleOAuthConfigured } from "@/lib/env";
import { encodeState } from "@/lib/oauth/state";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/gmail.readonly",
];

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=google_oauth_not_configured`,
      303
    );
  }
  const ctx = await requireWorkspaceContext();

  const state = encodeState(ctx.workspace.id);

  const redirectUri = `${env.appUrl}/api/oauth/google/callback`;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", env.googleClientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPES.join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);

  return NextResponse.redirect(url.toString(), 303);
}
