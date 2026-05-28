"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";
import type { AdminActionResult } from "./content";

// ai_provider_catalog ------------------------------------------------------

const ProviderSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(40)
    .regex(/^[a-z0-9_]+$/, "Lowercase letters, numbers, underscores only"),
  name: z.string().min(1, "Name is required").max(120),
  description: z.string().max(500).optional().nullable(),
  category: z.enum(["llm", "image", "voice", "embedding", "vision", "multimodal"]).default("llm"),
  supports_byok: z.boolean().default(true),
  requires_endpoint: z.boolean().default(false),
  default_endpoint: z.string().url().max(500).optional().or(z.literal("")).nullable(),
  oauth_supported: z.boolean().default(false),
  is_platform_default: z.boolean().default(false),
  status: z.enum(["active", "disabled", "beta"]).default("active"),
  sort_order: z.number().int().min(0).default(0),
});

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

function boolFrom(raw: FormDataEntryValue | null): boolean {
  if (raw === null) return false;
  const s = String(raw).toLowerCase();
  return s === "true" || s === "on" || s === "1";
}

function intFrom(raw: FormDataEntryValue | null, fallback = 0): number {
  if (raw === null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export async function upsertProvider(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = ProviderSchema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    description: strOrNull(formData.get("description")),
    category: formData.get("category") || "llm",
    supports_byok: boolFrom(formData.get("supports_byok")),
    requires_endpoint: boolFrom(formData.get("requires_endpoint")),
    default_endpoint: strOrNull(formData.get("default_endpoint")),
    oauth_supported: boolFrom(formData.get("oauth_supported")),
    is_platform_default: boolFrom(formData.get("is_platform_default")),
    status: formData.get("status") || "active",
    sort_order: intFrom(formData.get("sort_order")),
  });
  if (!parsed.success) {
    return {
      error: "Validation failed",
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createServerClient();
  const op = id
    ? supabase.from("ai_provider_catalog").update(parsed.data).eq("id", id).select("id, slug").single()
    : supabase.from("ai_provider_catalog").insert(parsed.data).select("id, slug").single();
  const { data, error } = await op;
  if (error) return { error: error.message };

  const row = data as { id: string; slug: string };
  await recordAudit({
    workspaceId: null,
    action: id ? "ai.provider.update" : "ai.provider.create",
    resource: `ai_provider:${row.id}`,
    metadata: { slug: row.slug, is_platform_default: parsed.data.is_platform_default },
  });
  revalidatePath("/admin/ai-providers");
  return { ok: true, id: row.id };
}

export async function deleteProvider(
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
    .from("ai_provider_catalog")
    .select("slug")
    .eq("id", id)
    .single();
  const { error } = await supabase.from("ai_provider_catalog").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "ai.provider.delete",
    resource: `ai_provider:${id}`,
    metadata: existing ? { slug: (existing as { slug: string }).slug } : {},
  });
  revalidatePath("/admin/ai-providers");
  return { ok: true };
}

// ai_model_catalog ---------------------------------------------------------

const ModelSchema = z.object({
  provider_slug: z.string().min(1, "Provider is required").max(40),
  slug: z.string().min(1, "Slug is required").max(80),
  name: z.string().min(1, "Name is required").max(120),
  display_name: z.string().max(120).optional().nullable(),
  context_window: z.number().int().min(0).optional().nullable(),
  max_output_tokens: z.number().int().min(0).optional().nullable(),
  input_price_per_1m_cents: z.number().int().min(0).optional().nullable(),
  output_price_per_1m_cents: z.number().int().min(0).optional().nullable(),
  supports_vision: z.boolean().default(false),
  supports_tools: z.boolean().default(false),
  supports_streaming: z.boolean().default(true),
  modality: z.enum(["text", "image", "voice", "embedding", "multimodal"]).default("text"),
  is_default: z.boolean().default(false),
  status: z.enum(["active", "deprecated", "beta", "disabled"]).default("active"),
});

function intOrNull(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export async function upsertModel(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = ModelSchema.safeParse({
    provider_slug: formData.get("provider_slug"),
    slug: formData.get("slug"),
    name: formData.get("name"),
    display_name: strOrNull(formData.get("display_name")),
    context_window: intOrNull(formData.get("context_window")),
    max_output_tokens: intOrNull(formData.get("max_output_tokens")),
    input_price_per_1m_cents: intOrNull(formData.get("input_price_per_1m_cents")),
    output_price_per_1m_cents: intOrNull(formData.get("output_price_per_1m_cents")),
    supports_vision: boolFrom(formData.get("supports_vision")),
    supports_tools: boolFrom(formData.get("supports_tools")),
    supports_streaming: boolFrom(formData.get("supports_streaming")),
    modality: formData.get("modality") || "text",
    is_default: boolFrom(formData.get("is_default")),
    status: formData.get("status") || "active",
  });
  if (!parsed.success) {
    return {
      error: "Validation failed",
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createServerClient();
  const op = id
    ? supabase.from("ai_model_catalog").update(parsed.data).eq("id", id).select("id, slug, provider_slug").single()
    : supabase.from("ai_model_catalog").insert(parsed.data).select("id, slug, provider_slug").single();
  const { data, error } = await op;
  if (error) return { error: error.message };

  const row = data as { id: string; slug: string; provider_slug: string };
  await recordAudit({
    workspaceId: null,
    action: id ? "ai.model.update" : "ai.model.create",
    resource: `ai_model:${row.id}`,
    metadata: { slug: row.slug, provider_slug: row.provider_slug },
  });
  revalidatePath("/admin/ai-providers");
  return { ok: true, id: row.id };
}

export async function deleteModel(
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
  const { error } = await supabase.from("ai_model_catalog").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "ai.model.delete",
    resource: `ai_model:${id}`,
  });
  revalidatePath("/admin/ai-providers");
  return { ok: true };
}
