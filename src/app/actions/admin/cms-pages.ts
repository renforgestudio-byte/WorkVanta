"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";
import type { AdminActionResult } from "./content";

const CmsPageSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(120)
    .regex(/^[a-z0-9-/]+$/, "Lowercase letters, numbers, dashes, and slashes only"),
  title: z.string().min(1, "Title is required").max(160),
  seo_title: z.string().max(160).optional().nullable(),
  seo_description: z.string().max(320).optional().nullable(),
  og_image_url: z.string().url().optional().or(z.literal("")).nullable(),
  category: z.enum(["marketing", "legal", "solutions", "system"]).default("marketing"),
  sections_json: z.array(z.unknown()).default([]),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

function parseSections(raw: FormDataEntryValue | null): unknown[] {
  if (!raw) return [];
  const str = String(raw).trim();
  if (!str) return [];
  try {
    const parsed = JSON.parse(str);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function upsertCmsPage(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = CmsPageSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    seo_title: strOrNull(formData.get("seo_title")),
    seo_description: strOrNull(formData.get("seo_description")),
    og_image_url: strOrNull(formData.get("og_image_url")),
    category: formData.get("category") || "marketing",
    sections_json: parseSections(formData.get("sections_json")),
    status: (formData.get("status") as string) || "draft",
  });
  if (!parsed.success) {
    return {
      error: "Validation failed",
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createServerClient();
  const payload =
    parsed.data.status === "published"
      ? { ...parsed.data, published_at: new Date().toISOString() }
      : parsed.data;

  const op = id
    ? supabase.from("cms_pages").update(payload).eq("id", id).select("id, slug").single()
    : supabase.from("cms_pages").insert(payload).select("id, slug").single();
  const { data, error } = await op;
  if (error) return { error: error.message };

  const row = data as { id: string; slug: string };
  await recordAudit({
    workspaceId: null,
    action: id ? "cms.page.update" : "cms.page.create",
    resource: `cms_page:${row.id}`,
    metadata: { slug: row.slug, status: parsed.data.status },
  });
  revalidatePath("/admin/cms/pages");
  revalidatePath("/admin/legal");
  revalidatePath(`/${row.slug}`);
  return { ok: true, id: row.id };
}

export async function publishCmsPage(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("cms_pages")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", id)
    .select("slug")
    .single();
  if (error) return { error: error.message };
  const slug = (data as { slug: string }).slug;
  await recordAudit({
    workspaceId: null,
    action: "cms.page.publish",
    resource: `cms_page:${id}`,
    metadata: { slug },
  });
  revalidatePath("/admin/cms/pages");
  revalidatePath(`/${slug}`);
  return { ok: true };
}

export async function unpublishCmsPage(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("cms_pages")
    .update({ status: "draft" })
    .eq("id", id)
    .select("slug")
    .single();
  if (error) return { error: error.message };
  const slug = (data as { slug: string }).slug;
  await recordAudit({
    workspaceId: null,
    action: "cms.page.unpublish",
    resource: `cms_page:${id}`,
    metadata: { slug },
  });
  revalidatePath("/admin/cms/pages");
  revalidatePath(`/${slug}`);
  return { ok: true };
}

export async function deleteCmsPage(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { data: existing } = await supabase
    .from("cms_pages")
    .select("slug")
    .eq("id", id)
    .single();
  const { error } = await supabase.from("cms_pages").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "cms.page.delete",
    resource: `cms_page:${id}`,
    metadata: existing ? { slug: (existing as { slug: string }).slug } : {},
  });
  revalidatePath("/admin/cms/pages");
  return { ok: true };
}
