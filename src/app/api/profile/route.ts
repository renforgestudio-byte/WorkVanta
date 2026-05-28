import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  if (!supabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`, 303);
  }
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`, 303);

  const form = await request.formData();
  const full_name = (form.get("full_name") as string | null)?.trim() || null;
  const phone = (form.get("phone") as string | null)?.trim() || null;
  const timezone = (form.get("timezone") as string | null)?.trim() || null;

  await supabase
    .from("profiles")
    .update({ full_name, phone, timezone })
    .eq("id", user.id);

  return NextResponse.redirect(`${origin}/app/profile?saved=1`, 303);
}
