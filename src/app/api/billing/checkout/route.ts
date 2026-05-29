import { NextResponse, type NextRequest } from "next/server";
import { env, isStripeConfigured } from "@/lib/env";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { createCheckoutSession } from "@/lib/stripe";

/**
 * Creates a Stripe Checkout session for the requested plan.
 * Honest behavior:
 *   - 503 if Stripe is not configured
 *   - 503 if the requested plan's price id is not configured
 *   - 403 if the caller is not an owner/admin
 *   - 303 redirect to the Stripe-hosted checkout URL on success
 */
async function handler(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);

  if (!supabaseConfigured()) {
    return NextResponse.redirect(`${origin}/setup-required`, 303);
  }
  if (!isStripeConfigured()) {
    return NextResponse.redirect(
      `${origin}/app/billing?error=stripe_not_configured`,
      303
    );
  }

  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = await createServerClient();
  const addonSlug = searchParams.get("addon");

  // Resolve the price: an AI add-on (by slug) or a base plan.
  let priceId: string | null = null;
  let successPath = "/app/billing?checkout=success";
  let errorPath = "/app/billing";

  if (addonSlug) {
    errorPath = "/app/billing/add-ons";
    const { data: addon } = await supabase
      .from("ai_addons")
      .select("slug,stripe_price_id,is_enterprise_only,status")
      .eq("slug", addonSlug)
      .maybeSingle();
    const a = addon as
      | { stripe_price_id: string | null; is_enterprise_only: boolean; status: string }
      | null;
    if (!a || a.status !== "published" || a.is_enterprise_only) {
      return NextResponse.redirect(`${origin}/app/billing/add-ons?error=addon_unavailable`, 303);
    }
    if (!a.stripe_price_id) {
      return NextResponse.redirect(`${origin}/app/billing/add-ons?error=addon_price_not_linked`, 303);
    }
    priceId = a.stripe_price_id;
    successPath = "/app/billing/add-ons?checkout=success";
  } else {
    const plan = (searchParams.get("plan") ?? "pro").toLowerCase();
    priceId = plan === "enterprise" ? env.stripePriceEnterprise : env.stripePricePro;
    if (!priceId) {
      return NextResponse.redirect(`${origin}/app/billing?error=price_not_configured_${plan}`, 303);
    }
  }

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();

  try {
    const session = await createCheckoutSession({
      customerId: (sub?.stripe_customer_id as string | undefined) ?? undefined,
      priceId,
      successUrl: `${env.appUrl}${successPath}`,
      cancelUrl: `${env.appUrl}${errorPath}`,
    });
    return NextResponse.redirect(session.url, 303);
  } catch (err) {
    const message = err instanceof Error ? err.message : "stripe_error";
    return NextResponse.redirect(
      `${origin}${errorPath}?error=${encodeURIComponent(message)}`,
      303
    );
  }
}

export { handler as GET, handler as POST };
