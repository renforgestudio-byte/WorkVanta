import { NextResponse, type NextRequest } from "next/server";
import { env, isSlackOAuthConfigured } from "@/lib/env";
import { decodeState } from "@/lib/oauth/state";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const TOKEN_ENDPOINT = "https://slack.com/api/oauth.v2.access";

interface SlackOAuthResponse {
  ok: boolean;
  error?: string;
  access_token?: string;
  scope?: string;
  bot_user_id?: string;
  app_id?: string;
  team?: { id: string; name: string };
  authed_user?: { id: string };
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  if (!supabaseConfigured() || !isSlackOAuthConfigured()) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=not_configured`,
      303
    );
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const err = searchParams.get("error");
  if (err) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=${encodeURIComponent(err)}`,
      303
    );
  }
  if (!code || !state) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=missing_code`,
      303
    );
  }

  const parsedState = decodeState(state);
  if (!parsedState) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=invalid_state`,
      303
    );
  }
  const ctx = await requireWorkspaceContext();
  if (ctx.workspace.id !== parsedState.ws) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=workspace_mismatch`,
      303
    );
  }

  const redirectUri = `${env.appUrl}/api/oauth/slack/callback`;
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.slackClientId,
      client_secret: env.slackClientSecret,
      redirect_uri: redirectUri,
    }),
  });
  const body = (await tokenRes.json()) as SlackOAuthResponse;
  if (!body.ok || !body.access_token) {
    console.error("[slack oauth]", body);
    return NextResponse.redirect(
      `${origin}/app/integrations?error=${encodeURIComponent(body.error ?? "slack_error")}`,
      303
    );
  }

  const supabase = await createServerClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id")
    .eq("provider", "slack")
    .maybeSingle();
  if (!integration) {
    return NextResponse.redirect(
      `${origin}/app/integrations?error=catalog_missing`,
      303
    );
  }

  await supabase.from("integration_connections").upsert(
    {
      workspace_id: ctx.workspace.id,
      integration_id: integration.id,
      status: "connected",
      external_account_label: body.team?.name ?? null,
      scopes: (body.scope ?? "").split(","),
      metadata: {
        team_id: body.team?.id,
        bot_user_id: body.bot_user_id,
        app_id: body.app_id,
        authed_user: body.authed_user?.id,
      },
      last_sync_at: new Date().toISOString(),
      last_error: null,
      connected_by: ctx.user.id,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id,integration_id" }
  );

  return NextResponse.redirect(
    `${origin}/app/integrations?connected=slack`,
    303
  );
}
