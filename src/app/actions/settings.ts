"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { assertPermission } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; error?: string };

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

const ProfileSchema = z.object({
  full_name: z.string().max(120).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  timezone: z.string().max(60).optional().nullable(),
});

export async function updateProfile(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = ProfileSchema.safeParse({
    full_name: strOrNull(formData.get("full_name")),
    phone: strOrNull(formData.get("phone")),
    timezone: strOrNull(formData.get("timezone")),
  });
  if (!parsed.success) return { error: "Invalid input" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", ctx.user.id);
  if (error) return { error: error.message };
  revalidatePath("/app/settings/profile");
  revalidatePath("/app", "layout");
  return { ok: true };
}

const WorkspaceSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  brand_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #2563EB")
    .optional()
    .or(z.literal(""))
    .nullable(),
  industry: z
    .enum(["real_estate", "contractor", "local_business", "healthcare", "other"])
    .optional(),
});

export async function updateWorkspaceSettings(
  formData: FormData
): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "workspace.update");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = WorkspaceSchema.safeParse({
    name: formData.get("name"),
    brand_color: strOrNull(formData.get("brand_color")),
    industry: (formData.get("industry") as string) || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      brand_color: parsed.data.brand_color || null,
      ...(parsed.data.industry ? { industry: parsed.data.industry } : {}),
    })
    .eq("id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "workspace.update",
    resource: `workspace:${ctx.workspace.id}`,
    metadata: { name: parsed.data.name },
  });
  revalidatePath("/app/settings/workspace");
  revalidatePath("/app", "layout");
  return { ok: true };
}
