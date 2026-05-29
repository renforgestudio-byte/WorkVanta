import { NextResponse, type NextRequest } from "next/server";
import { env, isStripeConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordWebhookEvent, markWebhookEvent } from "@/lib/webhooks";

// Stripe sends webhooks with raw bodies; we need to read the raw text for
// signature verification.
export const runtime = "nodejs";

interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
}

export async function POST(request: NextRequest) {
  if (!isStripeConfigured() || !env.stripeWebhookSecret) {
    return NextResponse.json(
      { error: "Stripe not configured" },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  const payload = await request.text();

  const ok = await verifyStripeSignature(
    payload,
    signature,
    env.stripeWebhookSecret
  );
  if (!ok) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  // Idempotency: Stripe may redeliver the same event id. Record it first;
  // skip processing on replay.
  const dedup = await recordWebhookEvent({
    provider: "stripe",
    eventType: event.type,
    idempotencyKey: event.id,
    signatureValid: true,
    payload: event,
  });
  if (dedup.alreadyProcessed) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Record<string, unknown>;
        const customerId = sub.customer as string;
        const status = sub.status as string;
        const cancelAt = sub.cancel_at_period_end as boolean;
        const currentPeriodEnd = sub.current_period_end as number | undefined;
        const currentPeriodStart = sub.current_period_start as number | undefined;
        const items = sub.items as { data: { price: { lookup_key?: string; id: string } }[] };
        const plan =
          items?.data?.[0]?.price?.lookup_key ??
          items?.data?.[0]?.price?.id ??
          "pro";

        // Find workspace by stripe_customer_id
        const { data: existing } = await admin
          .from("subscriptions")
          .select("workspace_id")
          .eq("stripe_customer_id", customerId)
          .maybeSingle();

        if (existing) {
          await admin
            .from("subscriptions")
            .update({
              stripe_subscription_id: sub.id as string,
              plan,
              status,
              cancel_at_period_end: cancelAt,
              current_period_start: currentPeriodStart
                ? new Date(currentPeriodStart * 1000).toISOString()
                : null,
              current_period_end: currentPeriodEnd
                ? new Date(currentPeriodEnd * 1000).toISOString()
                : null,
              updated_at: new Date().toISOString(),
            })
            .eq("workspace_id", existing.workspace_id);
        }
        break;
      }
      case "invoice.paid":
      case "invoice.finalized":
      case "invoice.payment_failed": {
        const invoice = event.data.object as Record<string, unknown>;
        const customerId = invoice.customer as string;
        const { data: existing } = await admin
          .from("subscriptions")
          .select("workspace_id")
          .eq("stripe_customer_id", customerId)
          .maybeSingle();
        if (existing) {
          await admin
            .from("billing_invoices")
            .upsert(
              {
                workspace_id: existing.workspace_id,
                stripe_invoice_id: invoice.id as string,
                number: invoice.number as string,
                amount_due: Number(invoice.amount_due ?? 0) / 100,
                currency: (invoice.currency as string)?.toUpperCase() ?? "USD",
                status: invoice.status as string,
                invoice_pdf: invoice.invoice_pdf as string,
                issued_at: invoice.created
                  ? new Date(Number(invoice.created) * 1000).toISOString()
                  : null,
                paid_at:
                  event.type === "invoice.paid"
                    ? new Date().toISOString()
                    : null,
              },
              { onConflict: "stripe_invoice_id" }
            );
        }
        break;
      }
      default:
        // Acknowledge unhandled events to prevent Stripe retries
        break;
    }
  } catch (err) {
    console.error("[stripe webhook]", err);
    await markWebhookEvent(dedup.eventId, "failed", (err as Error).message);
    return NextResponse.json({ error: "handler_error" }, { status: 500 });
  }

  await markWebhookEvent(dedup.eventId, "processed");
  return NextResponse.json({ received: true });
}

/**
 * Verifies the Stripe signature header using HMAC-SHA256.
 * Spec: https://docs.stripe.com/webhooks#verify-events
 * We use Web Crypto so this runs in any Next.js runtime.
 */
async function verifyStripeSignature(
  payload: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k, v];
    })
  );
  const timestamp = parts["t"];
  const expected = parts["v1"];
  if (!timestamp || !expected) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signedPayload)
  );
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (computed.length !== expected.length) return false;
  // constant-time compare
  let result = 0;
  for (let i = 0; i < computed.length; i++) {
    result |= computed.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return result === 0;
}
