"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { setActiveWorkspaceCookie } from "@/lib/workspace-context";

type CreateWorkspaceResult =
  | { ok: true; workspaceId: string; redirectTo: string }
  | { error: string };

const optionalText = (max: number) =>
  z.preprocess((value) => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }, z.string().max(max).nullable());

const schema = z.object({
  workspaceName: z.string().trim().min(2).max(80),
  industry: z.enum([
    "real_estate",
    "contractor",
    "local_business",
    "healthcare",
    "other",
  ]),
  customIndustryLabel: optionalText(80),
  fullName: z.string().trim().min(1).max(120),
  businessPhone: optionalText(40),
  website: optionalText(200),
});

function slugify(input: string) {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const suffix = randomUUID().replace(/-/g, "").slice(0, 8);
  return `${base || "workspace"}-${suffix}`;
}

function workspaceCreationError(error: { code?: string; message?: string }) {
  if (error.code === "23505") {
    return "A workspace with that generated slug already exists. Please try again.";
  }
  return error.message ?? "Could not create workspace.";
}

export async function createWorkspaceAction(
  formData: FormData
): Promise<CreateWorkspaceResult> {
  if (!supabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const parsed = schema.safeParse({
    workspaceName: formData.get("workspace_name"),
    industry: formData.get("industry"),
    customIndustryLabel: formData.get("custom_industry_label") || null,
    fullName: formData.get("full_name"),
    businessPhone: formData.get("business_phone") || null,
    website: formData.get("website") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (parsed.data.industry === "other" && !parsed.data.customIndustryLabel) {
    return { error: "Please tell us what kind of business this is." };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) {
    return { error: "Not signed in." };
  }

  const slug = slugify(parsed.data.workspaceName);

  const { data, error: rpcErr } = await supabase
    .rpc("create_workspace_with_owner", {
      p_name: parsed.data.workspaceName,
      p_slug: slug,
      p_industry: parsed.data.industry,
      p_full_name: parsed.data.fullName,
      p_business_type:
        parsed.data.industry === "other"
          ? parsed.data.customIndustryLabel
          : null,
      p_business_phone: parsed.data.businessPhone,
      p_website: parsed.data.website,
    })
    .single();

  const workspace = data as { workspace_id: string } | null;
  if (rpcErr || !workspace?.workspace_id) {
    return { error: workspaceCreationError(rpcErr ?? {}) };
  }

  // Open the brand-new workspace by default.
  await setActiveWorkspaceCookie(workspace.workspace_id);
  revalidatePath("/app");

  return {
    ok: true,
    workspaceId: workspace.workspace_id,
    redirectTo: `/app/${workspace.workspace_id}/dashboard`,
  };
}
