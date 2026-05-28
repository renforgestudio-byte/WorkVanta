"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";
import type { AdminActionResult } from "./content";

/**
 * Generic publish / unpublish toggles for the simpler CMS resources whose
 * "edit" drawer already exposes a status field, but where it's still useful
 * to publish from a table row without opening the drawer.
 *
 * Each action runs:
 *   1. assertSuperAdmin (env email + DB flag)
 *   2. validate the slim id payload with Zod
 *   3. update the status column
 *   4. record an audit entry with `<resource>.<verb>` action key
 *   5. revalidate the admin list path + the affected public path
 *
 * Page-specific actions like `publishCmsPage` / `unpublishCmsPage` live in
 * actions/admin/cms-pages.ts and aren't replaced by this module.
 */

const IdSchema = z.object({ id: z.string().uuid() });

type ResourceConfig = {
  table:
    | "platform_updates"
    | "faqs"
    | "testimonials"
    | "industry_solutions"
    | "pricing_plans"
    | "ai_addons";
  /** Audit log domain prefix (we suffix `.publish` / `.unpublish`). */
  audit: string;
  /** Public path(s) to revalidate so the public site re-fetches. */
  revalidate: string[];
};

const RESOURCES: Record<string, ResourceConfig> = {
  update: {
    table: "platform_updates",
    audit: "cms.update",
    revalidate: ["/admin/updates", "/updates", "/blog"],
  },
  faq: {
    table: "faqs",
    audit: "cms.faq",
    revalidate: ["/admin/faqs", "/", "/pricing"],
  },
  testimonial: {
    table: "testimonials",
    audit: "cms.testimonial",
    revalidate: ["/admin/testimonials", "/"],
  },
  industry: {
    table: "industry_solutions",
    audit: "cms.industry",
    revalidate: ["/admin/industries", "/solutions"],
  },
  pricing_plan: {
    table: "pricing_plans",
    audit: "billing.plan",
    revalidate: ["/admin/pricing", "/pricing"],
  },
  ai_addon: {
    table: "ai_addons",
    audit: "billing.ai_addon",
    revalidate: ["/admin/add-ons", "/pricing"],
  },
};

async function setStatus(
  resourceKey: string,
  formData: FormData,
  newStatus: "published" | "draft"
): Promise<AdminActionResult> {
  const config = RESOURCES[resourceKey];
  if (!config) return { error: `Unknown resource: ${resourceKey}` };
  try {
    await assertSuperAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = IdSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return { error: "Missing or invalid id" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from(config.table)
    .update({ status: newStatus })
    .eq("id", parsed.data.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: null,
    action: `${config.audit}.${newStatus === "published" ? "publish" : "unpublish"}`,
    resource: `${config.table}:${parsed.data.id}`,
  });
  for (const path of config.revalidate) revalidatePath(path);
  return { ok: true };
}

export async function publishUpdate(fd: FormData) {
  return setStatus("update", fd, "published");
}
export async function unpublishUpdate(fd: FormData) {
  return setStatus("update", fd, "draft");
}
export async function publishFaq(fd: FormData) {
  return setStatus("faq", fd, "published");
}
export async function unpublishFaq(fd: FormData) {
  return setStatus("faq", fd, "draft");
}
export async function publishTestimonial(fd: FormData) {
  return setStatus("testimonial", fd, "published");
}
export async function unpublishTestimonial(fd: FormData) {
  return setStatus("testimonial", fd, "draft");
}
export async function publishIndustry(fd: FormData) {
  return setStatus("industry", fd, "published");
}
export async function unpublishIndustry(fd: FormData) {
  return setStatus("industry", fd, "draft");
}
export async function publishPricingPlan(fd: FormData) {
  return setStatus("pricing_plan", fd, "published");
}
export async function unpublishPricingPlan(fd: FormData) {
  return setStatus("pricing_plan", fd, "draft");
}
export async function publishAiAddon(fd: FormData) {
  return setStatus("ai_addon", fd, "published");
}
export async function unpublishAiAddon(fd: FormData) {
  return setStatus("ai_addon", fd, "draft");
}
