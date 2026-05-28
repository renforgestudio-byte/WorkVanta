import { NextResponse, type NextRequest } from "next/server";
import { env, isSlackOAuthConfigured } from "@/lib/env";
import { encodeState } from "@/lib/oauth/state";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const SCOPES = ["chat:write", "channels:read", "users:read", "team:read"];

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  if (!isSlackOAuthConfigured()) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=slack_oauth_not_configured`,
      303
    );
  }
  const ctx = await requireWorkspaceContext();

  const state = encodeState(ctx.workspace.id);
  const redirectUri = `${env.appUrl}/api/oauth/slack/callback`;
  const url = new URL("https://slack.com/oauth/v2/authorize");
  url.searchParams.set("client_id", env.slackClientId);
  url.searchParams.set("scope", SCOPES.join(","));
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);

  return NextResponse.redirect(url.toString(), 303);
}
