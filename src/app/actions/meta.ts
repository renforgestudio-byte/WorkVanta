"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const linkSchema = z.object({
  page_id: z.string().min(3).max(64),
  page_name: z.string().max(200).optional().nullable(),
  form_id: z.string().max(64).optional().nullable(),
});

type Result = { error?: string; ok?: true };

export async function linkMetaPageAction(formData: FormData): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can link Meta pages." };
  }

  const parsed = linkSchema.safeParse({
    page_id: (formData.get("page_id") as string)?.trim(),
    page_name: (formData.get("page_name") as string)?.trim() || null,
    form_id: (formData.get("form_id") as string)?.trim() || null,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.from("meta_page_links").upsert(
    {
      workspace_id: ctx.workspace.id,
      page_id: parsed.data.page_id,
      page_name: parsed.data.page_name,
      form_id: parsed.data.form_id,
    },
    { onConflict: "page_id" }
  );
  if (error) return { error: error.message };

  revalidatePath("/app/integrations");
  return { ok: true };
}

export async function unlinkMetaPageAction(pageId: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can unlink Meta pages." };
  }
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("meta_page_links")
    .delete()
    .eq("page_id", pageId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  revalidatePath("/app/integrations");
  return { ok: true };
}
