"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { recordAudit } from "@/lib/auth/audit";

export type NoteResult =
  | { ok: true; id?: string }
  | { ok?: false; error?: string };

const AddNoteSchema = z.object({
  entity_type: z.string().min(1).max(60),
  entity_id: z.string().uuid(),
  body: z.string().min(1, "Note can't be empty").max(8000),
  visibility: z.enum(["team", "admin", "private"]).default("team"),
  revalidate_path: z.string().max(300).optional(),
});

/**
 * Internal notes are NOT visible to clients/customers — they're team-only
 * (or admin-only / private per the visibility column). Used on CRM records,
 * tasks, patients, etc. RLS enforces the visibility rules at read time.
 */
export async function addInternalNote(input: unknown): Promise<NoteResult> {
  const parsed = AddNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid note" };
  }
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("internal_notes")
    .insert({
      workspace_id: ctx.workspace.id,
      entity_type: parsed.data.entity_type,
      entity_id: parsed.data.entity_id,
      body: parsed.data.body,
      visibility: parsed.data.visibility,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "note.create",
    resource: `${parsed.data.entity_type}:${parsed.data.entity_id}`,
    metadata: { visibility: parsed.data.visibility },
  });
  if (parsed.data.revalidate_path) revalidatePath(parsed.data.revalidate_path);
  return { ok: true, id: (data as { id: string }).id };
}

const DeleteNoteSchema = z.object({
  id: z.string().uuid(),
  revalidate_path: z.string().max(300).optional(),
});

export async function deleteInternalNote(input: unknown): Promise<NoteResult> {
  const parsed = DeleteNoteSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("internal_notes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "note.delete",
    resource: `internal_note:${parsed.data.id}`,
  });
  if (parsed.data.revalidate_path) revalidatePath(parsed.data.revalidate_path);
  return { ok: true };
}
