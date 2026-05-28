"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type Result = { error?: string; ok?: true; id?: string };

async function ensureWorkspace(sopId: string, workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("sops")
    .select("id,workspace_id")
    .eq("id", sopId)
    .maybeSingle();
  if (!data || data.workspace_id !== workspaceId) return null;
  return supabase;
}

const stepSchema = z.object({
  sop_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  required: z.boolean().default(true),
  estimated_minutes: z.number().int().min(0).max(60 * 24).optional().nullable(),
});

export async function addSopStepAction(formData: FormData): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const sopId = formData.get("sop_id") as string;
  const supabase = await ensureWorkspace(sopId, ctx.workspace.id);
  if (!supabase) return { error: "SOP not found in your workspace." };

  const parsed = stepSchema.safeParse({
    sop_id: sopId,
    title: (formData.get("title") as string)?.trim(),
    description: (formData.get("description") as string)?.trim() || null,
    required: formData.get("required") !== "false",
    estimated_minutes: formData.get("estimated_minutes")
      ? Number(formData.get("estimated_minutes"))
      : null,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Compute next position
  const { data: lastSteps } = await supabase
    .from("sop_steps")
    .select("position")
    .eq("sop_id", sopId)
    .order("position", { ascending: false })
    .limit(1);
  const nextPos =
    Array.isArray(lastSteps) && lastSteps[0]
      ? Number(lastSteps[0].position ?? 0) + 1
      : 0;

  const { error } = await supabase.from("sop_steps").insert({
    sop_id: sopId,
    workspace_id: ctx.workspace.id,
    position: nextPos,
    title: parsed.data.title,
    description: parsed.data.description,
    required: parsed.data.required,
    estimated_minutes: parsed.data.estimated_minutes,
  });
  if (error) return { error: error.message };

  revalidatePath(`/app/sops/${sopId}`);
  return { ok: true };
}

export async function removeSopStepAction(stepId: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const { data: step } = await supabase
    .from("sop_steps")
    .select("id,sop_id,workspace_id")
    .eq("id", stepId)
    .maybeSingle();
  if (!step || step.workspace_id !== ctx.workspace.id) {
    return { error: "Step not found." };
  }
  const { error } = await supabase.from("sop_steps").delete().eq("id", stepId);
  if (error) return { error: error.message };
  revalidatePath(`/app/sops/${step.sop_id}`);
  return { ok: true };
}

export async function publishSopAction(sopId: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  const supabase = await ensureWorkspace(sopId, ctx.workspace.id);
  if (!supabase) return { error: "SOP not found." };
  const { error } = await supabase
    .from("sops")
    .update({ status: "published" })
    .eq("id", sopId);
  if (error) return { error: error.message };
  revalidatePath(`/app/sops/${sopId}`);
  revalidatePath("/app/sops");
  return { ok: true };
}

const startSchema = z.object({
  sop_id: z.string().uuid(),
  assignee_id: z.string().uuid().optional().nullable(),
});

export async function startSopInstanceAction(
  payload: { sop_id: string; assignee_id?: string | null }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  const supabase = await ensureWorkspace(payload.sop_id, ctx.workspace.id);
  if (!supabase) return { error: "SOP not found." };

  const parsed = startSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid payload." };

  const { data: steps } = await supabase
    .from("sop_steps")
    .select("id")
    .eq("sop_id", parsed.data.sop_id)
    .order("position", { ascending: true });

  const { data: instance, error } = await supabase
    .from("sop_instances")
    .insert({
      workspace_id: ctx.workspace.id,
      sop_id: parsed.data.sop_id,
      assigned_to: parsed.data.assignee_id ?? ctx.user.id,
      status: "in_progress",
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !instance) return { error: error?.message ?? "Could not start." };

  if (Array.isArray(steps) && steps.length > 0) {
    await supabase.from("sop_instance_steps").insert(
      (steps as { id: string }[]).map((s) => ({
        instance_id: instance.id,
        step_id: s.id,
        workspace_id: ctx.workspace.id,
      }))
    );
  }

  revalidatePath(`/app/sops/${parsed.data.sop_id}`);
  return { ok: true, id: instance.id };
}

const toggleStepSchema = z.object({
  instance_step_id: z.string().uuid(),
  completed: z.boolean(),
});

export async function toggleSopStepAction(
  payload: { instance_step_id: string; completed: boolean }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const parsed = toggleStepSchema.safeParse(payload);
  if (!parsed.success) return { error: "Invalid payload." };

  // Verify workspace
  const { data: row } = await supabase
    .from("sop_instance_steps")
    .select("id,workspace_id,instance_id")
    .eq("id", parsed.data.instance_step_id)
    .maybeSingle();
  if (!row || row.workspace_id !== ctx.workspace.id) {
    return { error: "Step not found." };
  }

  const { error } = await supabase
    .from("sop_instance_steps")
    .update({
      completed: parsed.data.completed,
      completed_at: parsed.data.completed ? new Date().toISOString() : null,
      completed_by: parsed.data.completed ? ctx.user.id : null,
    })
    .eq("id", parsed.data.instance_step_id);
  if (error) return { error: error.message };

  // If all completed → mark instance completed
  const { data: remaining } = await supabase
    .from("sop_instance_steps")
    .select("completed")
    .eq("instance_id", row.instance_id);
  const allDone =
    Array.isArray(remaining) && remaining.length > 0
      ? remaining.every((r) => r.completed === true)
      : false;
  if (allDone) {
    await supabase
      .from("sop_instances")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", row.instance_id);
  }

  revalidatePath("/app/sops");
  return { ok: true };
}
