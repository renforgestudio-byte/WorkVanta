"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type Result = { error?: string; ok?: true };

const approveSchema = z.object({
  entry_id: z.string().uuid(),
});

export async function approveTimesheetAction(
  payload: { entry_id: string }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin" && ctx.role !== "manager") {
    return { error: "Only managers, admins, and owners can approve." };
  }
  const parsed = approveSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid payload." };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("timesheets")
    .update({
      approved: true,
      approved_by: ctx.user.id,
      approved_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.entry_id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/timesheets/approvals");
  revalidatePath("/app/timesheets/team");
  return { ok: true };
}

export async function rejectTimesheetAction(
  payload: { entry_id: string }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin" && ctx.role !== "manager") {
    return { error: "Only managers, admins, and owners can reject." };
  }
  const parsed = approveSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid payload." };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("timesheets")
    .delete()
    .eq("id", parsed.data.entry_id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/timesheets/approvals");
  return { ok: true };
}
