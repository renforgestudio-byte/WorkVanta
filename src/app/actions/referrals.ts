"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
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

const ReferralSchema = z.object({
  referrer_name: z.string().max(160).optional().nullable(),
  referred_name: z.string().min(1, "Referred name is required").max(160),
  referred_email: z.string().email().optional().or(z.literal("")).nullable(),
  referred_phone: z.string().max(40).optional().nullable(),
  status: z.enum(["new", "contacted", "qualified", "converted", "declined"]).default("new"),
  reward_status: z.enum(["pending", "approved", "paid", "none"]).default("pending"),
  reward_amount: z.number().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export async function upsertReferral(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  const rewardRaw = formData.get("reward_amount");
  const parsed = ReferralSchema.safeParse({
    referrer_name: strOrNull(formData.get("referrer_name")),
    referred_name: formData.get("referred_name"),
    referred_email: strOrNull(formData.get("referred_email")),
    referred_phone: strOrNull(formData.get("referred_phone")),
    status: formData.get("status") || "new",
    reward_status: formData.get("reward_status") || "pending",
    reward_amount: rewardRaw ? Number(rewardRaw) : null,
    notes: strOrNull(formData.get("notes")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid referral" };
  }
  const supabase = await createServerClient();
  const payload = id
    ? parsed.data
    : { ...parsed.data, workspace_id: ctx.workspace.id, created_by: ctx.user.id, owner_id: ctx.user.id };
  const op = id
    ? supabase.from("referrals").update(parsed.data).eq("id", id).eq("workspace_id", ctx.workspace.id).select("id").single()
    : supabase.from("referrals").insert(payload).select("id").single();
  const { data, error } = await op;
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: id ? "referral.update" : "referral.create",
    resource: `referral:${(data as { id: string }).id}`,
    metadata: { status: parsed.data.status },
  });
  revalidatePath("/app/crm/referrals");
  return { ok: true, id: (data as { id: string }).id };
}

export async function deleteReferral(formData: FormData): Promise<Result> {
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
    .from("referrals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "referral.delete",
    resource: `referral:${id}`,
  });
  revalidatePath("/app/crm/referrals");
  return { ok: true };
}
