"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { assertPermission } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

const TemplateSchema = z.object({
  kind: z
    .enum([
      "email",
      "sms",
      "message",
      "sop",
      "document",
      "proposal",
      "contract",
      "invoice",
      "generic",
    ])
    .default("generic"),
  name: z.string().min(1, "Name is required").max(160),
  description: z.string().max(500).optional().nullable(),
  subject: z.string().max(300).optional().nullable(),
  body: z.string().max(20000).optional().nullable(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

export async function upsertTemplate(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = TemplateSchema.safeParse({
    kind: formData.get("kind") || "generic",
    name: formData.get("name"),
    description: strOrNull(formData.get("description")),
    subject: strOrNull(formData.get("subject")),
    body: strOrNull(formData.get("body")),
    status: formData.get("status") || "draft",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid template" };
  }
  const supabase = await createServerClient();
  const payload = id
    ? parsed.data
    : { ...parsed.data, workspace_id: ctx.workspace.id, created_by: ctx.user.id };
  const op = id
    ? supabase.from("templates").update(parsed.data).eq("id", id).eq("workspace_id", ctx.workspace.id).select("id").single()
    : supabase.from("templates").insert(payload).select("id").single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: id ? "template.update" : "template.create",
    resource: `template:${(data as { id: string }).id}`,
    metadata: { kind: parsed.data.kind },
  });
  revalidatePath("/app/templates");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteTemplate(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.delete");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("templates")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "template.delete",
    resource: `template:${id}`,
  });
  revalidatePath("/app/templates");
  return { ok: true };
}
