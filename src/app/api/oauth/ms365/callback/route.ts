import { NextResponse, type NextRequest } from "next/server";
import { env, isMicrosoftOAuthConfigured } from "@/lib/env";
import { decodeState } from "@/lib/oauth/state";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const TOKEN_ENDPOINT =
  "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const ME_ENDPOINT = "https://graph.microsoft.com/v1.0/me";

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
  id_token?: string;
}

interface MsUser {
  id: string;
  userPrincipalName?: string;
  mail?: string;
  displayName?: string;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  if (!supabaseConfigured() || !isMicrosoftOAuthConfigured()) {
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

  const redirectUri = `${env.appUrl}/api/oauth/ms365/callback`;
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.msClientId,
      client_secret: env.msClientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    const detail = await tokenRes.text();
    console.error("[ms365 oauth]", detail);
    return NextResponse.redirect(
      `${origin}/app/integrations?error=token_exchange_failed`,
      303
    );
  }
  const tokens = (await tokenRes.json()) as TokenResponse;

  const meRes = await fetch(ME_ENDPOINT, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const me = meRes.ok ? ((await meRes.json()) as MsUser) : null;

  const supabase = await createServerClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id")
    .eq("provider", "microsoft_365")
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
      external_account_label: me?.mail ?? me?.userPrincipalName ?? me?.displayName ?? null,
      scopes: tokens.scope.split(" "),
      metadata: {
        sub: me?.id,
        token_type: tokens.token_type,
        expires_in: tokens.expires_in,
        has_refresh_token: Boolean(tokens.refresh_token),
      },
      last_sync_at: new Date().toISOString(),
      last_error: null,
      connected_by: ctx.user.id,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id,integration_id" }
  );

  return NextResponse.redirect(
    `${origin}/app/integrations?connected=microsoft_365`,
    303
  );
}
