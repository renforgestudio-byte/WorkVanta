"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

const LogSchema = z.object({
  entity_type: z.enum(["lead", "deal", "contact", "company", "client", "referral"]),
  entity_id: z.string().uuid(),
  activity_type: z.enum([
    "call",
    "email",
    "meeting",
    "note",
    "task",
    "sms",
    "other",
  ]),
  subject: z.string().min(1, "Subject is required").max(200),
  body: z.string().max(4000).optional().nullable(),
  outcome: z.string().max(200).optional().nullable(),
  duration_minutes: z.number().int().min(0).max(100000).optional().nullable(),
  revalidate_path: z.string().max(300).optional(),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}
function intOrNull(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/**
 * Log a structured CRM touchpoint (call/email/meeting/...) against any CRM
 * record. Distinct from comments (free text) and activity_logs (audit). Used
 * for sales reporting + the per-record activity timeline.
 */
export async function logCrmActivity(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = LogSchema.safeParse({
    entity_type: formData.get("entity_type"),
    entity_id: formData.get("entity_id"),
    activity_type: formData.get("activity_type"),
    subject: formData.get("subject"),
    body: strOrNull(formData.get("body")),
    outcome: strOrNull(formData.get("outcome")),
    duration_minutes: intOrNull(formData.get("duration_minutes")),
    revalidate_path: strOrNull(formData.get("revalidate_path")) ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid activity" };
  }
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("crm_activities")
    .insert({
      workspace_id: ctx.workspace.id,
      entity_type: parsed.data.entity_type,
      entity_id: parsed.data.entity_id,
      activity_type: parsed.data.activity_type,
      subject: parsed.data.subject,
      body: parsed.data.body,
      outcome: parsed.data.outcome,
      duration_minutes: parsed.data.duration_minutes,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  // Also drop a lightweight activity_logs row so it shows in the global feed.
  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: parsed.data.entity_type,
    entity_id: parsed.data.entity_id,
    action: `crm.${parsed.data.activity_type}`,
    metadata: { subject: parsed.data.subject },
  });

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "crm.activity.log",
    resource: `${parsed.data.entity_type}:${parsed.data.entity_id}`,
    metadata: { activity_type: parsed.data.activity_type },
  });
  if (parsed.data.revalidate_path) revalidatePath(parsed.data.revalidate_path);
  return { ok: true, id: (data as { id: string }).id };
}
