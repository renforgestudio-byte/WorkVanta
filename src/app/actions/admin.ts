"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type Result = { error?: string; ok?: true };

async function requireAdmin() {
  if (!supabaseConfigured()) {
    return { error: "Supabase not configured." } as const;
  }
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can perform this action." } as const;
  }
  const supabase = await createServerClient();
  return { ctx, supabase } as const;
}

const memberSchema = z.object({
  member_id: z.string().uuid(),
  role: z.enum(["admin", "manager", "member", "viewer"]).optional(),
});

export async function updateMemberRoleAction(
  payload: { member_id: string; role: "admin" | "manager" | "member" | "viewer" }
): Promise<Result> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = memberSchema.safeParse(payload);
  if (!parsed.success || !parsed.data.role) {
    return { error: "Invalid input" };
  }

  // Don't allow demoting the workspace owner via this action
  const { data: member } = await guard.supabase
    .from("workspace_members")
    .select("user_id,role")
    .eq("id", payload.member_id)
    .eq("workspace_id", guard.ctx.workspace.id)
    .maybeSingle();
  if (!member) return { error: "Member not found" };
  if (member.role === "owner") {
    return { error: "Cannot change the owner's role." };
  }

  const { error } = await guard.supabase
    .from("workspace_members")
    .update({ role: parsed.data.role })
    .eq("id", payload.member_id)
    .eq("workspace_id", guard.ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/settings");
  return { ok: true };
}

export async function removeMemberAction(memberId: string): Promise<Result> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  // Prevent removing the owner
  const { data: member } = await guard.supabase
    .from("workspace_members")
    .select("user_id,role")
    .eq("id", memberId)
    .eq("workspace_id", guard.ctx.workspace.id)
    .maybeSingle();
  if (!member) return { error: "Member not found" };
  if (member.role === "owner") {
    return { error: "Cannot remove the workspace owner." };
  }

  const { error } = await guard.supabase
    .from("workspace_members")
    .delete()
    .eq("id", memberId)
    .eq("workspace_id", guard.ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/settings");
  return { ok: true };
}

export async function revokeInvitationAction(
  invitationId: string
): Promise<Result> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const { error } = await guard.supabase
    .from("workspace_invitations")
    .delete()
    .eq("id", invitationId)
    .eq("workspace_id", guard.ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/settings");
  return { ok: true };
}

export async function disconnectIntegrationAction(
  integrationId: string
): Promise<Result> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const { error } = await guard.supabase
    .from("integration_connections")
    .delete()
    .eq("integration_id", integrationId)
    .eq("workspace_id", guard.ctx.workspace.id);
  if (error) return { error: error.message };

  revalidatePath("/app/integrations");
  return { ok: true };
}
