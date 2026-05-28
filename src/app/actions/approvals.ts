"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

const CreateSchema = z.object({
  request_type: z.string().min(1).max(60),
  subject_entity_type: z.string().min(1).max(60),
  subject_entity_id: z.string().uuid(),
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

export async function createApprovalRequest(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = CreateSchema.safeParse({
    request_type: formData.get("request_type"),
    subject_entity_type: formData.get("subject_entity_type"),
    subject_entity_id: formData.get("subject_entity_id"),
    title: formData.get("title"),
    description: strOrNull(formData.get("description")),
    priority: formData.get("priority") || "normal",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request" };
  }
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("approval_requests")
    .insert({
      workspace_id: ctx.workspace.id,
      ...parsed.data,
      requested_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "approval.request",
    resource: `approval_request:${(data as { id: string }).id}`,
    metadata: { request_type: parsed.data.request_type },
  });
  revalidatePath("/app/approvals");
  return { ok: true, id: (data as { id: string }).id };
}

const DecideSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(2000).optional().nullable(),
});

/**
 * Decide an approval request. Writes the decision row + flips the request
 * status. Approvers are gated by workspace write access (RLS); a fuller
 * per-step approver check arrives with the multi-step approval UI later.
 */
export async function decideApproval(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = DecideSchema.safeParse({
    id: formData.get("id"),
    decision: formData.get("decision"),
    notes: strOrNull(formData.get("notes")),
  });
  if (!parsed.success) return { error: "Invalid decision" };
  const supabase = await createServerClient();

  const { error: decisionErr } = await supabase.from("approval_decisions").insert({
    request_id: parsed.data.id,
    workspace_id: ctx.workspace.id,
    decided_by: ctx.user.id,
    decision: parsed.data.decision,
    notes: parsed.data.notes,
  });
  if (decisionErr) return { error: decisionErr.message };

  const { error: updateErr } = await supabase
    .from("approval_requests")
    .update({
      status: parsed.data.decision === "approved" ? "approved" : "rejected",
      completed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("workspace_id", ctx.workspace.id);
  if (updateErr) return { error: updateErr.message };

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: `approval.${parsed.data.decision}`,
    resource: `approval_request:${parsed.data.id}`,
  });
  revalidatePath("/app/approvals");
  return { ok: true };
}
