"use server";

import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export interface TablePreferences {
  scope: string;
  visible_columns: string[];
  column_widths: Record<string, number>;
  sort: Array<{ key: string; direction: "asc" | "desc" }>;
  density: "comfortable" | "compact";
  active_view_id: string | null;
}

const scopeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_-]*$/i);

const saveSchema = z.object({
  scope: scopeSchema,
  visible_columns: z.array(z.string()).max(64).optional(),
  column_widths: z.record(z.number().int().min(20).max(2000)).optional(),
  sort: z
    .array(
      z.object({ key: z.string(), direction: z.enum(["asc", "desc"]) })
    )
    .max(8)
    .optional(),
  density: z.enum(["comfortable", "compact"]).optional(),
  active_view_id: z.string().uuid().nullable().optional(),
});

type Result = { ok?: true; error?: string };

export async function getTablePreferences(
  scope: string
): Promise<TablePreferences | null> {
  if (!supabaseConfigured()) return null;
  const ctx = await requireWorkspaceContext();
  const parsed = scopeSchema.safeParse(scope);
  if (!parsed.success) return null;

  const supabase = await createServerClient();
  const { data } = await supabase
    .from("user_table_preferences")
    .select(
      "scope,visible_columns_json,column_widths_json,sort_json,density,active_view_id"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("user_id", ctx.user.id)
    .eq("scope", parsed.data)
    .maybeSingle();

  if (!data) return null;

  return {
    scope: data.scope as string,
    visible_columns: (data.visible_columns_json as string[]) ?? [],
    column_widths:
      (data.column_widths_json as Record<string, number>) ?? {},
    sort:
      (data.sort_json as Array<{
        key: string;
        direction: "asc" | "desc";
      }>) ?? [],
    density: (data.density as "comfortable" | "compact") ?? "comfortable",
    active_view_id: (data.active_view_id as string | null) ?? null,
  };
}

export async function saveTablePreferences(
  input: z.input<typeof saveSchema>
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid preferences." };

  const supabase = await createServerClient();
  const patch: Record<string, unknown> = {
    workspace_id: ctx.workspace.id,
    user_id: ctx.user.id,
    scope: parsed.data.scope,
  };
  if (parsed.data.visible_columns)
    patch.visible_columns_json = parsed.data.visible_columns;
  if (parsed.data.column_widths)
    patch.column_widths_json = parsed.data.column_widths;
  if (parsed.data.sort) patch.sort_json = parsed.data.sort;
  if (parsed.data.density) patch.density = parsed.data.density;
  if (parsed.data.active_view_id !== undefined)
    patch.active_view_id = parsed.data.active_view_id;

  const { error } = await supabase
    .from("user_table_preferences")
    .upsert(patch, { onConflict: "workspace_id,user_id,scope" });

  if (error) return { error: error.message };
  return { ok: true };
}
