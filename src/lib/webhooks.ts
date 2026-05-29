import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Webhook idempotency guard. Every inbound webhook (Stripe, Meta, etc.) must
 * record its event here BEFORE processing. The `webhook_events` table has a
 * `unique (provider, idempotency_key)` constraint (migration 0013), so a
 * replayed event collides and we return `alreadyProcessed: true` — the caller
 * skips re-processing.
 *
 * Uses the service-role admin client because webhook routes are unauthenticated
 * (the provider's signature is the auth) and the table is super-admin-RLS only.
 */
export interface WebhookRecordResult {
  /** True when this idempotency_key was already recorded — skip processing. */
  alreadyProcessed: boolean;
  /** The webhook_events row id (new or existing). */
  eventId: string | null;
}

export async function recordWebhookEvent(input: {
  provider: string;
  eventType: string;
  idempotencyKey: string;
  workspaceId?: string | null;
  signatureValid?: boolean;
  payload: unknown;
}): Promise<WebhookRecordResult> {
  const admin = createAdminClient();

  // Insert; on unique-conflict the row already exists → replay.
  const { data, error } = await admin
    .from("webhook_events")
    .insert({
      provider: input.provider,
      event_type: input.eventType,
      idempotency_key: input.idempotencyKey,
      workspace_id: input.workspaceId ?? null,
      signature_valid: input.signatureValid ?? null,
      payload_json: input.payload ?? {},
      status: "processing",
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = unique_violation → already recorded → idempotent replay.
    if ((error as { code?: string }).code === "23505") {
      const { data: existing } = await admin
        .from("webhook_events")
        .select("id")
        .eq("provider", input.provider)
        .eq("idempotency_key", input.idempotencyKey)
        .maybeSingle();
      return {
        alreadyProcessed: true,
        eventId: (existing as { id: string } | null)?.id ?? null,
      };
    }
    // Any other error: don't block processing, but signal no dedup row.
    return { alreadyProcessed: false, eventId: null };
  }

  return { alreadyProcessed: false, eventId: (data as { id: string }).id };
}

/** Mark a recorded webhook event terminal. Best-effort; never throws. */
export async function markWebhookEvent(
  eventId: string | null,
  status: "processed" | "failed" | "ignored",
  lastError?: string
): Promise<void> {
  if (!eventId) return;
  try {
    const admin = createAdminClient();
    await admin
      .from("webhook_events")
      .update({
        status,
        last_error: lastError ?? null,
        processed_at: new Date().toISOString(),
      })
      .eq("id", eventId);
  } catch {
    // best-effort
  }
}
