import { NextResponse, type NextRequest } from "next/server";
import { env, isMicrosoftOAuthConfigured } from "@/lib/env";
import { encodeState } from "@/lib/oauth/state";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const SCOPES = [
  "openid",
  "email",
  "profile",
  "offline_access",
  "Calendars.Read",
  "Mail.Read",
  "User.Read",
];

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  if (!isMicrosoftOAuthConfigured()) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=ms_oauth_not_configured`,
      303
    );
  }
  const ctx = await requireWorkspaceContext();

  const state = encodeState(ctx.workspace.id);
  const redirectUri = `${env.appUrl}/api/oauth/ms365/callback`;
  const url = new URL(
    "https://login.microsoftonline.com/common/oauth2/v2.0/authorize"
  );
  url.searchParams.set("client_id", env.msClientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPES.join(" "));
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("state", state);

  return NextResponse.redirect(url.toString(), 303);
}
