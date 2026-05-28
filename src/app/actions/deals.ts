"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const moveSchema = z.object({
  deal_id: z.string().uuid(),
  stage_id: z.string().uuid(),
});

type Result = { error?: string; ok?: true };

export async function moveDealToStageAction(
  payload: { deal_id: string; stage_id: string }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = moveSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid payload." };

  const supabase = await createServerClient();

  // Verify stage belongs to the same workspace (RLS would block otherwise,
  // but we surface a clear error here).
  const { data: stage } = await supabase
    .from("pipeline_stages")
    .select("id,workspace_id,win_probability")
    .eq("id", parsed.data.stage_id)
    .maybeSingle();
  if (!stage || stage.workspace_id !== ctx.workspace.id) {
    return { error: "Stage not found in your workspace." };
  }

  const { error } = await supabase
    .from("deals")
    .update({ stage_id: parsed.data.stage_id })
    .eq("id", parsed.data.deal_id)
    .eq("workspace_id", ctx.workspace.id);

  if (error) return { error: error.message };

  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "deal",
    entity_id: parsed.data.deal_id,
    action: "moved_stage",
    metadata: { stage_id: parsed.data.stage_id },
  });

  revalidatePath("/app/pipeline");
  return { ok: true };
}
