import "server-only";
import { env } from "@/lib/env";

/**
 * Light Stripe REST wrapper. We avoid pulling the `stripe` SDK as a hard
 * dependency until billing is enabled — these helpers hit the public REST API
 * directly with the secret key. Swap to the SDK when billing volume justifies
 * it.
 */

interface StripeError {
  message: string;
}

async function stripeFetch<T>(
  path: string,
  init: RequestInit & { searchParams?: Record<string, string> } = {}
): Promise<T> {
  if (!env.stripeSecretKey) {
    throw new Error("Stripe is not configured (STRIPE_SECRET_KEY missing).");
  }
  const url = new URL(`https://api.stripe.com/v1${path}`);
  if (init.searchParams) {
    Object.entries(init.searchParams).forEach(([k, v]) =>
      url.searchParams.set(k, v)
    );
  }
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${env.stripeSecretKey}`,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: StripeError };
    throw new Error(
      body.error?.message ?? `Stripe error (${res.status} ${res.statusText})`
    );
  }
  return (await res.json()) as T;
}

export async function createBillingPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const body = new URLSearchParams({
    customer: customerId,
    return_url: returnUrl,
  });
  return stripeFetch("/billing_portal/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
}

export async function createCheckoutSession({
  customerId,
  priceId,
  successUrl,
  cancelUrl,
}: {
  customerId?: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ url: string }> {
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: successUrl,
    cancel_url: cancelUrl,
  });
  if (customerId) body.set("customer", customerId);
  return stripeFetch("/checkout/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
}
