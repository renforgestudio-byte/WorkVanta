"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";
import type { AdminActionResult } from "./content";

const BannerSchema = z.object({
  message: z.string().min(1, "Message is required").max(280),
  link_url: z.string().url().max(500).optional().or(z.literal("")).nullable(),
  link_label: z.string().max(60).optional().nullable(),
  severity: z.enum(["info", "success", "warning", "danger"]).default("info"),
  audience: z.enum(["all", "anonymous", "authenticated"]).default("all"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  starts_at: z.string().datetime().optional().nullable().or(z.literal("")),
  ends_at: z.string().datetime().optional().nullable().or(z.literal("")),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

function tsOrNull(raw: FormDataEntryValue | null): string | null {
  const v = strOrNull(raw);
  if (!v) return null;
  // <input type="datetime-local"> emits "YYYY-MM-DDTHH:mm" — convert to ISO.
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export async function upsertBanner(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = BannerSchema.safeParse({
    message: formData.get("message"),
    link_url: strOrNull(formData.get("link_url")),
    link_label: strOrNull(formData.get("link_label")),
    severity: formData.get("severity") || "info",
    audience: formData.get("audience") || "all",
    status: formData.get("status") || "draft",
    starts_at: tsOrNull(formData.get("starts_at")) ?? undefined,
    ends_at: tsOrNull(formData.get("ends_at")) ?? undefined,
  });
  if (!parsed.success) {
    return {
      error: "Validation failed",
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }
  const payload = {
    ...parsed.data,
    starts_at: tsOrNull(formData.get("starts_at")),
    ends_at: tsOrNull(formData.get("ends_at")),
  };

  const supabase = await createServerClient();
  const op = id
    ? supabase.from("platform_banners").update(payload).eq("id", id).select("id").single()
    : supabase.from("platform_banners").insert(payload).select("id").single();
  const { data, error } = await op;
  if (error) return { error: error.message };

  const row = data as { id: string };
  await recordAudit({
    workspaceId: null,
    action: id ? "platform_banner.update" : "platform_banner.create",
    resource: `platform_banner:${row.id}`,
    metadata: {
      severity: parsed.data.severity,
      status: parsed.data.status,
      audience: parsed.data.audience,
    },
  });
  revalidatePath("/admin/platform-banners");
  revalidatePath("/");
  return { ok: true, id: row.id };
}

export async function publishBanner(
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
  const { error } = await supabase
    .from("platform_banners")
    .update({ status: "published" })
    .eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "platform_banner.publish",
    resource: `platform_banner:${id}`,
  });
  revalidatePath("/admin/platform-banners");
  revalidatePath("/");
  return { ok: true };
}

export async function unpublishBanner(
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
  const { error } = await supabase
    .from("platform_banners")
    .update({ status: "draft" })
    .eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "platform_banner.unpublish",
    resource: `platform_banner:${id}`,
  });
  revalidatePath("/admin/platform-banners");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteBanner(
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
  const { error } = await supabase.from("platform_banners").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "platform_banner.delete",
    resource: `platform_banner:${id}`,
  });
  revalidatePath("/admin/platform-banners");
  revalidatePath("/");
  return { ok: true };
}
