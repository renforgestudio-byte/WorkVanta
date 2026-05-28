import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  if (!supabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`, 303);
  }
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const form = await request.formData();

  if (!["owner", "admin"].includes(ctx.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const name = (form.get("name") as string | null)?.trim();
  const brand_color = (form.get("brand_color") as string | null)?.trim() || null;

  await supabase
    .from("workspaces")
    .update({
      ...(name ? { name } : {}),
      brand_color,
    })
    .eq("id", ctx.workspace.id);

  return NextResponse.redirect(`${origin}/app/settings?saved=1`, 303);
}
