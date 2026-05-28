"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export interface SavedView {
  id: string;
  scope: string;
  name: string;
  description: string | null;
  config: Record<string, unknown>;
  is_shared: boolean;
  is_default: boolean;
  created_by: string;
  created_at: string;
}

type ListResult =
  | { ok: true; views: SavedView[] }
  | { error: string; views?: never };

type MutateResult = { ok?: true; id?: string; error?: string };

const scopeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_-]*$/i, "Scope must be a slug.");

const configSchema = z.record(z.unknown());

const saveSchema = z.object({
  scope: scopeSchema,
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(280).optional(),
  config: configSchema,
  is_shared: z.boolean().default(false),
  is_default: z.boolean().default(false),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(280).nullable().optional(),
  config: configSchema.optional(),
  is_shared: z.boolean().optional(),
  is_default: z.boolean().optional(),
});

const deleteSchema = z.object({ id: z.string().uuid() });

export async function listSavedViews(scope: string): Promise<ListResult> {
  if (!supabaseConfigured()) return { ok: true, views: [] };
  const ctx = await requireWorkspaceContext();

  const parsed = scopeSchema.safeParse(scope);
  if (!parsed.success) return { error: "Invalid scope." };

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("saved_views")
    .select(
      "id,scope,name,description,config_json,is_shared,is_default,created_by,created_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("scope", parsed.data)
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) return { error: error.message };

  return {
    ok: true,
    views: (data ?? []).map((row) => ({
      id: row.id as string,
      scope: row.scope as string,
      name: row.name as string,
      description: (row.description as string | null) ?? null,
      config: (row.config_json as Record<string, unknown>) ?? {},
      is_shared: Boolean(row.is_shared),
      is_default: Boolean(row.is_default),
      created_by: row.created_by as string,
      created_at: row.created_at as string,
    })),
  };
}

export async function saveSavedView(
  input: z.input<typeof saveSchema>
): Promise<MutateResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid view payload." };

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("saved_views")
    .insert({
      workspace_id: ctx.workspace.id,
      scope: parsed.data.scope,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      config_json: parsed.data.config,
      is_shared: parsed.data.is_shared,
      is_default: parsed.data.is_default,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  // Audit (use generic activity_logs since this isn't a critical mutation).
  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "saved_view",
    entity_id: data.id,
    action: "created",
    metadata: { scope: parsed.data.scope, is_shared: parsed.data.is_shared },
  });

  return { ok: true, id: data.id as string };
}

export async function updateSavedView(
  input: z.input<typeof updateSchema>
): Promise<MutateResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid update payload." };

  const supabase = await createServerClient();
  const patch: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) patch.name = parsed.data.name;
  if (parsed.data.description !== undefined)
    patch.description = parsed.data.description;
  if (parsed.data.config !== undefined) patch.config_json = parsed.data.config;
  if (parsed.data.is_shared !== undefined) patch.is_shared = parsed.data.is_shared;
  if (parsed.data.is_default !== undefined)
    patch.is_default = parsed.data.is_default;

  const { error } = await supabase
    .from("saved_views")
    .update(patch)
    .eq("id", parsed.data.id)
    .eq("workspace_id", ctx.workspace.id);

  if (error) return { error: error.message };
  return { ok: true, id: parsed.data.id };
}

export async function deleteSavedView(
  input: z.input<typeof deleteSchema>
): Promise<MutateResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid id." };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("saved_views")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("workspace_id", ctx.workspace.id);

  if (error) return { error: error.message };

  revalidatePath("/app", "layout");
  return { ok: true, id: parsed.data.id };
}
