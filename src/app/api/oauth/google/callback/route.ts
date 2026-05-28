import { NextResponse, type NextRequest } from "next/server";
import { env, isGoogleOAuthConfigured } from "@/lib/env";
import { decodeState } from "@/lib/oauth/state";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
  id_token?: string;
}

interface UserInfo {
  sub: string;
  email?: string;
  name?: string;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);

  if (!supabaseConfigured() || !isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/app/integrations?error=not_configured`, 303);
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

  // Exchange code → tokens
  const redirectUri = `${env.appUrl}/api/oauth/google/callback`;
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    const detail = await tokenRes.text();
    console.error("[google oauth]", detail);
    return NextResponse.redirect(
      `${origin}/app/integrations?error=token_exchange_failed`,
      303
    );
  }
  const tokens = (await tokenRes.json()) as TokenResponse;

  const userInfoRes = await fetch(USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const userInfo = userInfoRes.ok
    ? ((await userInfoRes.json()) as UserInfo)
    : null;

  const supabase = await createServerClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id")
    .eq("provider", "google_workspace")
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
      external_account_label: userInfo?.email ?? userInfo?.name ?? null,
      scopes: tokens.scope.split(" "),
      metadata: {
        sub: userInfo?.sub,
        token_type: tokens.token_type,
        expires_in: tokens.expires_in,
        // We do not persist tokens here. Production: store in a separate
        // encrypted secrets table or Supabase Vault.
        has_refresh_token: Boolean(tokens.refresh_token),
      },
      last_sync_at: new Date().toISOString(),
      last_error: null,
      connected_by: ctx.user.id,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id,integration_id" }
  );

  return NextResponse.redirect(`${origin}/app/integrations?connected=google_workspace`, 303);
}
