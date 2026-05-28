"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { assertPermission } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

const FormSchema = z.object({
  name: z.string().min(1, "Name is required").max(160),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and dashes only"),
  description: z.string().max(500).optional().nullable(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  visibility: z.enum(["internal", "public", "password_protected"]).default("internal"),
  success_message: z.string().max(400).optional().nullable(),
  redirect_url: z.string().url().max(500).optional().or(z.literal("")).nullable(),
});

export async function upsertForm(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = FormSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: strOrNull(formData.get("description")),
    status: formData.get("status") || "draft",
    visibility: formData.get("visibility") || "internal",
    success_message: strOrNull(formData.get("success_message")),
    redirect_url: strOrNull(formData.get("redirect_url")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid form" };
  }
  const supabase = await createServerClient();
  const payload = id
    ? parsed.data
    : { ...parsed.data, workspace_id: ctx.workspace.id, created_by: ctx.user.id };
  const op = id
    ? supabase.from("forms").update(parsed.data).eq("id", id).eq("workspace_id", ctx.workspace.id).select("id").single()
    : supabase.from("forms").insert(payload).select("id").single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  const newId = (data as { id: string }).id;
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: id ? "form.update" : "form.create",
    resource: `form:${newId}`,
    metadata: { slug: parsed.data.slug, status: parsed.data.status },
  });
  revalidatePath("/app/forms");
  if (!id) redirect(`/app/forms/${newId}`);
  revalidatePath(`/app/forms/${newId}`);
  return { ok: true, id: newId };
}

export async function deleteForm(formData: FormData): Promise<Result> {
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
    .from("forms")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "form.delete",
    resource: `form:${id}`,
  });
  revalidatePath("/app/forms");
  redirect("/app/forms");
}

const FieldSchema = z.object({
  form_id: z.string().uuid(),
  key: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9_]+$/, "Lowercase letters, numbers, underscores only"),
  label: z.string().min(1).max(160),
  field_type: z.enum([
    "text",
    "textarea",
    "email",
    "phone",
    "number",
    "date",
    "select",
    "checkbox",
  ]),
  required: z.boolean().default(false),
  help_text: z.string().max(300).optional().nullable(),
  options_csv: z.string().max(1000).optional().nullable(),
});

export async function addFormField(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = FieldSchema.safeParse({
    form_id: formData.get("form_id"),
    key: formData.get("key"),
    label: formData.get("label"),
    field_type: formData.get("field_type"),
    required: formData.get("required") === "on",
    help_text: strOrNull(formData.get("help_text")),
    options_csv: strOrNull(formData.get("options_csv")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid field" };
  }
  const supabase = await createServerClient();
  // Append at the end.
  const { count } = await supabase
    .from("form_fields")
    .select("id", { count: "exact", head: true })
    .eq("form_id", parsed.data.form_id);
  const options =
    parsed.data.options_csv && (parsed.data.field_type === "select")
      ? parsed.data.options_csv.split(",").map((s) => s.trim()).filter(Boolean)
      : [];
  const { error } = await supabase.from("form_fields").insert({
    form_id: parsed.data.form_id,
    workspace_id: ctx.workspace.id,
    position: count ?? 0,
    key: parsed.data.key,
    label: parsed.data.label,
    field_type: parsed.data.field_type,
    required: parsed.data.required,
    help_text: parsed.data.help_text,
    options_json: options,
  });
  if (error) return { error: error.message };
  revalidatePath(`/app/forms/${parsed.data.form_id}`);
  return { ok: true };
}

export async function deleteFormField(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.delete");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const formId = strOrNull(formData.get("form_id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("form_fields")
    .delete()
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  if (formId) revalidatePath(`/app/forms/${formId}`);
  return { ok: true };
}
