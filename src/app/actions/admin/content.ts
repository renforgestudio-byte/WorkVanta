"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";

// Shared result shape for all admin server actions. Form components read
// `errors` (field-keyed) or `error` (single message); success surfaces `ok`.
export type AdminActionResult =
  | { ok: true; id?: string }
  | { ok?: false; error?: string; errors?: Record<string, string[]> };

// Common helpers ----------------------------------------------------------

const StatusEnum = z.enum(["draft", "published", "archived"]);

function fieldErrors<T extends z.ZodTypeAny>(
  parsed: z.SafeParseError<z.infer<T>>
): AdminActionResult {
  return {
    error: "Validation failed",
    errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
  };
}

function intOrNull(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

// ============== TESTIMONIALS ==============================================
const TestimonialSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  title: z.string().max(120).optional().nullable(),
  company: z.string().max(120).optional().nullable(),
  quote: z.string().min(1, "Quote is required").max(2000),
  avatar_url: z.string().url().optional().or(z.literal("")).nullable(),
  logo_url: z.string().url().optional().or(z.literal("")).nullable(),
  industry: z.string().max(60).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  status: StatusEnum.default("draft"),
});

export async function upsertTestimonial(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = TestimonialSchema.safeParse({
    name: formData.get("name"),
    title: strOrNull(formData.get("title")),
    company: strOrNull(formData.get("company")),
    quote: formData.get("quote"),
    avatar_url: strOrNull(formData.get("avatar_url")),
    logo_url: strOrNull(formData.get("logo_url")),
    industry: strOrNull(formData.get("industry")),
    sort_order: intOrNull(formData.get("sort_order")) ?? 0,
    status: (formData.get("status") as string) || "draft",
  });
  if (!parsed.success) return fieldErrors(parsed);

  const supabase = await createServerClient();
  const op = id
    ? supabase.from("testimonials").update(parsed.data).eq("id", id).select().single()
    : supabase.from("testimonials").insert(parsed.data).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };

  await recordAudit({
    workspaceId: null,
    action: id ? "cms.testimonial.update" : "cms.testimonial.create",
    resource: `testimonial:${(data as { id: string }).id}`,
    metadata: { name: parsed.data.name },
  });
  revalidatePath("/admin/testimonials");
  revalidatePath("/");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteTestimonial(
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
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "cms.testimonial.delete",
    resource: `testimonial:${id}`,
  });
  revalidatePath("/admin/testimonials");
  return { ok: true };
}

// ============== FAQS ======================================================
const FaqSchema = z.object({
  category: z.string().min(1).max(40).default("general"),
  question: z.string().min(1, "Question is required").max(280),
  answer: z.string().min(1, "Answer is required").max(4000),
  sort_order: z.number().int().min(0).default(0),
  status: StatusEnum.default("draft"),
});

export async function upsertFaq(formData: FormData): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = FaqSchema.safeParse({
    category: formData.get("category") || "general",
    question: formData.get("question"),
    answer: formData.get("answer"),
    sort_order: intOrNull(formData.get("sort_order")) ?? 0,
    status: (formData.get("status") as string) || "draft",
  });
  if (!parsed.success) return fieldErrors(parsed);
  const supabase = await createServerClient();
  const op = id
    ? supabase.from("faqs").update(parsed.data).eq("id", id).select().single()
    : supabase.from("faqs").insert(parsed.data).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: id ? "cms.faq.update" : "cms.faq.create",
    resource: `faq:${(data as { id: string }).id}`,
  });
  revalidatePath("/admin/faqs");
  revalidatePath("/");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteFaq(formData: FormData): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing id" };
  const supabase = await createServerClient();
  const { error } = await supabase.from("faqs").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "cms.faq.delete",
    resource: `faq:${id}`,
  });
  revalidatePath("/admin/faqs");
  return { ok: true };
}

// ============== INDUSTRY SOLUTIONS =======================================
const IndustrySchema = z.object({
  industry_key: z.string().min(1).max(40),
  title: z.string().min(1).max(160),
  tagline: z.string().max(280).optional().nullable(),
  hero_image_url: z.string().url().optional().or(z.literal("")).nullable(),
  modules_json: z.array(z.string()).default([]),
  benefits_json: z.array(z.string()).default([]),
  compliance_notes: z.string().max(2000).optional().nullable(),
  sort_order: z.number().int().min(0).default(0),
  status: StatusEnum.default("draft"),
});

function parseJsonArray(raw: FormDataEntryValue | null): string[] {
  if (!raw) return [];
  const str = String(raw).trim();
  if (!str) return [];
  // Accept either newline-separated text or JSON array.
  if (str.startsWith("[")) {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return str
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function upsertIndustry(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = IndustrySchema.safeParse({
    industry_key: formData.get("industry_key"),
    title: formData.get("title"),
    tagline: strOrNull(formData.get("tagline")),
    hero_image_url: strOrNull(formData.get("hero_image_url")),
    modules_json: parseJsonArray(formData.get("modules_json")),
    benefits_json: parseJsonArray(formData.get("benefits_json")),
    compliance_notes: strOrNull(formData.get("compliance_notes")),
    sort_order: intOrNull(formData.get("sort_order")) ?? 0,
    status: (formData.get("status") as string) || "draft",
  });
  if (!parsed.success) return fieldErrors(parsed);
  const supabase = await createServerClient();
  const op = id
    ? supabase.from("industry_solutions").update(parsed.data).eq("id", id).select().single()
    : supabase.from("industry_solutions").insert(parsed.data).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: id ? "cms.industry.update" : "cms.industry.create",
    resource: `industry:${(data as { id: string }).id}`,
    metadata: { industry_key: parsed.data.industry_key },
  });
  revalidatePath("/admin/industries");
  revalidatePath(`/solutions/${parsed.data.industry_key}`);
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteIndustry(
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
  const { error } = await supabase.from("industry_solutions").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "cms.industry.delete",
    resource: `industry:${id}`,
  });
  revalidatePath("/admin/industries");
  return { ok: true };
}

// ============== PLATFORM UPDATES =========================================
const UpdateSchema = z.object({
  slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and dashes only"),
  title: z.string().min(1).max(160),
  body: z.string().min(1).max(20000),
  category: z.string().max(40).default("release"),
  severity: z.enum(["info", "warning", "critical"]).default("info"),
  audience: z.string().max(40).default("all"),
  publish_date: z.string().nullable().optional(),
  pinned: z.boolean().default(false),
  status: StatusEnum.default("draft"),
});

export async function upsertUpdate(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const publishDate = strOrNull(formData.get("publish_date"));
  const parsed = UpdateSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    body: formData.get("body"),
    category: formData.get("category") || "release",
    severity: formData.get("severity") || "info",
    audience: formData.get("audience") || "all",
    publish_date: publishDate,
    pinned: formData.get("pinned") === "on",
    status: (formData.get("status") as string) || "draft",
  });
  if (!parsed.success) return fieldErrors(parsed);
  const payload = {
    ...parsed.data,
    publish_date: parsed.data.publish_date ?? null,
  };
  const supabase = await createServerClient();
  const op = id
    ? supabase.from("platform_updates").update(payload).eq("id", id).select().single()
    : supabase.from("platform_updates").insert(payload).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: id ? "cms.update.update" : "cms.update.create",
    resource: `update:${(data as { id: string }).id}`,
    metadata: { slug: parsed.data.slug },
  });
  revalidatePath("/admin/updates");
  revalidatePath("/updates");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteUpdate(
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
  const { error } = await supabase.from("platform_updates").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "cms.update.delete",
    resource: `update:${id}`,
  });
  revalidatePath("/admin/updates");
  return { ok: true };
}

// ============== PRICING PLANS ============================================
const PricingPlanSchema = z.object({
  slug: z.string().min(1).max(40).regex(/^[a-z0-9_-]+$/, "Lowercase letters, numbers, _ and - only"),
  name: z.string().min(1).max(80),
  tagline: z.string().max(280).optional().nullable(),
  monthly_price: z.number().int().nullable(),
  annual_price: z.number().int().nullable(),
  seat_limit: z.number().int().min(0).nullable(),
  features_json: z.array(z.string()).default([]),
  is_featured: z.boolean().default(false),
  is_enterprise: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: StatusEnum.default("draft"),
  stripe_product_id: z.string().max(120).optional().nullable(),
  stripe_monthly_price_id: z.string().max(120).optional().nullable(),
  stripe_annual_price_id: z.string().max(120).optional().nullable(),
});

export async function upsertPricingPlan(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = PricingPlanSchema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    tagline: strOrNull(formData.get("tagline")),
    monthly_price: intOrNull(formData.get("monthly_price")),
    annual_price: intOrNull(formData.get("annual_price")),
    seat_limit: intOrNull(formData.get("seat_limit")),
    features_json: parseJsonArray(formData.get("features_json")),
    is_featured: formData.get("is_featured") === "on",
    is_enterprise: formData.get("is_enterprise") === "on",
    sort_order: intOrNull(formData.get("sort_order")) ?? 0,
    status: (formData.get("status") as string) || "draft",
    stripe_product_id: strOrNull(formData.get("stripe_product_id")),
    stripe_monthly_price_id: strOrNull(formData.get("stripe_monthly_price_id")),
    stripe_annual_price_id: strOrNull(formData.get("stripe_annual_price_id")),
  });
  if (!parsed.success) return fieldErrors(parsed);
  const supabase = await createServerClient();
  const op = id
    ? supabase.from("pricing_plans").update(parsed.data).eq("id", id).select().single()
    : supabase.from("pricing_plans").insert(parsed.data).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: id ? "billing.plan.update" : "billing.plan.create",
    resource: `pricing_plan:${(data as { id: string }).id}`,
    metadata: { slug: parsed.data.slug },
  });
  revalidatePath("/admin/pricing");
  revalidatePath("/pricing");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deletePricingPlan(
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
  const { error } = await supabase.from("pricing_plans").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "billing.plan.delete",
    resource: `pricing_plan:${id}`,
  });
  revalidatePath("/admin/pricing");
  revalidatePath("/pricing");
  return { ok: true };
}

// ============== AI ADD-ONS ===============================================
const AddonSchema = z.object({
  slug: z.string().min(1).max(40).regex(/^[a-z0-9_-]+$/, "Lowercase letters, numbers, _ and - only"),
  name: z.string().min(1).max(80),
  description: z.string().max(2000).optional().nullable(),
  price: z.number().int().min(0),
  billing_interval: z.string().max(20).default("monthly"),
  included_credits: z.number().int().min(0).nullable(),
  models_allowed: z.array(z.string()).default([]),
  is_enterprise_only: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: StatusEnum.default("draft"),
  stripe_product_id: z.string().max(120).optional().nullable(),
  stripe_price_id: z.string().max(120).optional().nullable(),
});

export async function upsertAiAddon(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const parsed = AddonSchema.safeParse({
    slug: formData.get("slug"),
    name: formData.get("name"),
    description: strOrNull(formData.get("description")),
    price: intOrNull(formData.get("price")) ?? 0,
    billing_interval: formData.get("billing_interval") || "monthly",
    included_credits: intOrNull(formData.get("included_credits")),
    models_allowed: parseJsonArray(formData.get("models_allowed")),
    is_enterprise_only: formData.get("is_enterprise_only") === "on",
    sort_order: intOrNull(formData.get("sort_order")) ?? 0,
    status: (formData.get("status") as string) || "draft",
    stripe_product_id: strOrNull(formData.get("stripe_product_id")),
    stripe_price_id: strOrNull(formData.get("stripe_price_id")),
  });
  if (!parsed.success) return fieldErrors(parsed);
  const supabase = await createServerClient();
  const op = id
    ? supabase.from("ai_addons").update(parsed.data).eq("id", id).select().single()
    : supabase.from("ai_addons").insert(parsed.data).select().single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: id ? "billing.addon.update" : "billing.addon.create",
    resource: `ai_addon:${(data as { id: string }).id}`,
    metadata: { slug: parsed.data.slug },
  });
  revalidatePath("/admin/add-ons");
  revalidatePath("/pricing");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteAiAddon(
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
  const { error } = await supabase.from("ai_addons").delete().eq("id", id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "billing.addon.delete",
    resource: `ai_addon:${id}`,
  });
  revalidatePath("/admin/add-ons");
  revalidatePath("/pricing");
  return { ok: true };
}

// ============== FEATURE FLAGS ============================================
export async function toggleFeatureFlag(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const key = strOrNull(formData.get("key"));
  const enabled = formData.get("enabled") === "true";
  if (!key) return { error: "Missing key" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("feature_flags")
    .update({ enabled_globally: enabled })
    .eq("key", key);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: "platform.feature_flag.toggle",
    resource: `feature_flag:${key}`,
    metadata: { enabled },
  });
  revalidatePath("/admin/feature-flags");
  return { ok: true };
}
