import { NextResponse, type NextRequest } from "next/server";
import { env, isStripeConfigured } from "@/lib/env";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { createBillingPortalSession } from "@/lib/stripe";

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);

  if (!supabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`, 303);
  }
  if (!isStripeConfigured()) {
    return NextResponse.redirect(`${origin}/app/billing?error=stripe_not_configured`, 303);
  }

  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = await createServerClient();
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();

  const customerId = sub?.stripe_customer_id as string | undefined;
  if (!customerId) {
    return NextResponse.redirect(
      `${origin}/app/billing?error=no_customer`,
      303
    );
  }

  try {
    const session = await createBillingPortalSession({
      customerId,
      returnUrl: `${env.appUrl}/app/billing`,
    });
    return NextResponse.redirect(session.url, 303);
  } catch (err) {
    const message = err instanceof Error ? err.message : "stripe_error";
    return NextResponse.redirect(
      `${origin}/app/billing?error=${encodeURIComponent(message)}`,
      303
    );
  }
}
