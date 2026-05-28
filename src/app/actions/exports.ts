"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export type ExportFormat = "csv" | "xlsx" | "json" | "pdf" | "google_sheets";
export type ExportStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "expired";

export interface ExportJobRow {
  id: string;
  entity_type: string;
  format: ExportFormat;
  status: ExportStatus;
  row_count: number | null;
  storage_path: string | null;
  external_url: string | null;
  error_message: string | null;
  expires_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

const ENTITY_TYPES = [
  "leads",
  "deals",
  "contacts",
  "companies",
  "clients",
  "tasks",
  "sops",
  "documents",
  "timesheets",
  "messages",
  "calendar_events",
] as const;

const createSchema = z.object({
  entity_type: z.enum(ENTITY_TYPES),
  format: z.enum(["csv", "xlsx", "json", "pdf", "google_sheets"]),
  filters: z.record(z.unknown()).default({}),
  columns: z.array(z.string()).max(64).default([]),
  saved_view_id: z.string().uuid().nullable().optional(),
});

type CreateResult = { ok?: true; job?: ExportJobRow; error?: string };

export async function createExportJob(
  input: z.input<typeof createSchema>
): Promise<CreateResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid export payload." };

  const supabase = await createServerClient();
  // Default expiry: 7 days from creation.
  const expires_at = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabase
    .from("export_jobs")
    .insert({
      workspace_id: ctx.workspace.id,
      entity_type: parsed.data.entity_type,
      format: parsed.data.format,
      filters_json: parsed.data.filters,
      columns_json: parsed.data.columns,
      saved_view_id: parsed.data.saved_view_id ?? null,
      status: "queued",
      expires_at,
      created_by: ctx.user.id,
    })
    .select(
      "id,entity_type,format,status,row_count,storage_path,external_url,error_message,expires_at,started_at,ended_at,created_at"
    )
    .single();

  if (error || !data) return { error: error?.message ?? "Insert failed." };

  // Audit critical action (data export).
  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "export_job",
    entity_id: data.id,
    action: "queued",
    metadata: {
      target_entity: parsed.data.entity_type,
      format: parsed.data.format,
    },
  });

  revalidatePath("/app", "layout");
  return { ok: true, job: data as unknown as ExportJobRow };
}

export async function getExportJob(id: string): Promise<ExportJobRow | null> {
  if (!supabaseConfigured()) return null;
  const ctx = await requireWorkspaceContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createServerClient();
  const { data } = await supabase
    .from("export_jobs")
    .select(
      "id,entity_type,format,status,row_count,storage_path,external_url,error_message,expires_at,started_at,ended_at,created_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as ExportJobRow) ?? null;
}

export async function listRecentExportJobs(
  entityType?: string,
  limit = 10
): Promise<ExportJobRow[]> {
  if (!supabaseConfigured()) return [];
  const ctx = await requireWorkspaceContext();

  const supabase = await createServerClient();
  let q = supabase
    .from("export_jobs")
    .select(
      "id,entity_type,format,status,row_count,storage_path,external_url,error_message,expires_at,started_at,ended_at,created_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 50));
  if (entityType) q = q.eq("entity_type", entityType);
  const { data } = await q;
  return (data as unknown as ExportJobRow[]) ?? [];
}
