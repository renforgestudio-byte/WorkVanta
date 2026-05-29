import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import {
  ACTIVE_WORKSPACE_COOKIE,
  ACTIVE_WORKSPACE_COOKIE_OPTIONS,
} from "@/lib/workspace-context";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ workspace_id: string }> }
) {
  const { origin } = new URL(request.url);

  if (!supabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`);
  }

  const { workspace_id: workspaceId } = await params;
  if (!UUID_RE.test(workspaceId)) {
    return NextResponse.redirect(`${origin}/app/no-access`);
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", `/app/${workspaceId}/dashboard`);
    return NextResponse.redirect(loginUrl);
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!membership) {
    return NextResponse.redirect(`${origin}/app/no-access`);
  }

  const response = NextResponse.redirect(`${origin}/app`);
  response.cookies.set(
    ACTIVE_WORKSPACE_COOKIE,
    workspaceId,
    ACTIVE_WORKSPACE_COOKIE_OPTIONS
  );
  return response;
}
