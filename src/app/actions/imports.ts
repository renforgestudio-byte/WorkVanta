"use server";

import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export type ImportStatus =
  | "queued"
  | "validating"
  | "running"
  | "succeeded"
  | "partial"
  | "failed"
  | "cancelled";

export interface ImportJobRow {
  id: string;
  entity_type: string;
  source: "csv" | "google_sheets" | "google_contacts" | "xlsx" | "api";
  status: ImportStatus;
  total_rows: number | null;
  rows_succeeded: number;
  rows_failed: number;
  rows_skipped: number;
  column_mapping: Record<string, string>;
  error_message: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

const ENTITY_TYPES = [
  "leads",
  "contacts",
  "companies",
  "clients",
  "tasks",
  "deals",
  "properties",
  "patients",
] as const;

const createSchema = z.object({
  entity_type: z.enum(ENTITY_TYPES),
  source: z.enum(["csv", "google_sheets", "google_contacts", "xlsx", "api"]),
  source_metadata: z.record(z.unknown()).default({}),
  storage_path: z.string().min(1).max(500).nullable().optional(),
  column_mapping: z.record(z.string()).default({}),
  total_rows: z.number().int().min(0).max(1_000_000).optional(),
  options: z.record(z.unknown()).default({}),
});

const addRowsSchema = z.object({
  job_id: z.string().uuid(),
  rows: z
    .array(
      z.object({
        row_number: z.number().int().min(0),
        raw: z.record(z.unknown()),
      })
    )
    .min(1)
    .max(1000),
});

const setStatusSchema = z.object({
  job_id: z.string().uuid(),
  status: z.enum([
    "queued",
    "validating",
    "running",
    "succeeded",
    "partial",
    "failed",
    "cancelled",
  ]),
  error_message: z.string().max(2000).optional(),
});

type CreateResult = { ok?: true; job?: ImportJobRow; error?: string };
type GenericResult = { ok?: true; error?: string };

export async function createImportJob(
  input: z.input<typeof createSchema>
): Promise<CreateResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid import payload." };

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("import_jobs")
    .insert({
      workspace_id: ctx.workspace.id,
      entity_type: parsed.data.entity_type,
      source: parsed.data.source,
      source_metadata_json: parsed.data.source_metadata,
      storage_path: parsed.data.storage_path ?? null,
      column_mapping_json: parsed.data.column_mapping,
      options_json: parsed.data.options,
      total_rows: parsed.data.total_rows ?? null,
      status: "queued",
      created_by: ctx.user.id,
    })
    .select(
      "id,entity_type,source,status,total_rows,rows_succeeded,rows_failed,rows_skipped,column_mapping_json,error_message,started_at,ended_at,created_at"
    )
    .single();

  if (error || !data) return { error: error?.message ?? "Insert failed." };

  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "import_job",
    entity_id: data.id,
    action: "created",
    metadata: { target_entity: parsed.data.entity_type, source: parsed.data.source },
  });

  const job: ImportJobRow = {
    id: data.id as string,
    entity_type: data.entity_type as string,
    source: data.source as ImportJobRow["source"],
    status: data.status as ImportStatus,
    total_rows: data.total_rows as number | null,
    rows_succeeded: data.rows_succeeded as number,
    rows_failed: data.rows_failed as number,
    rows_skipped: data.rows_skipped as number,
    column_mapping:
      (data.column_mapping_json as Record<string, string>) ?? {},
    error_message: (data.error_message as string | null) ?? null,
    started_at: (data.started_at as string | null) ?? null,
    ended_at: (data.ended_at as string | null) ?? null,
    created_at: data.created_at as string,
  };

  return { ok: true, job };
}

export async function addImportRows(
  input: z.input<typeof addRowsSchema>
): Promise<GenericResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = addRowsSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid rows payload." };

  const supabase = await createServerClient();

  // Make sure the job belongs to this workspace.
  const { data: job } = await supabase
    .from("import_jobs")
    .select("id,workspace_id")
    .eq("id", parsed.data.job_id)
    .maybeSingle();
  if (!job || job.workspace_id !== ctx.workspace.id) {
    return { error: "Import job not found." };
  }

  const insertRows = parsed.data.rows.map((r) => ({
    workspace_id: ctx.workspace.id,
    import_job_id: parsed.data.job_id,
    row_number: r.row_number,
    raw_data_json: r.raw,
    status: "pending" as const,
  }));

  const { error } = await supabase.from("import_job_rows").insert(insertRows);
  if (error) return { error: error.message };

  return { ok: true };
}

export async function setImportJobStatus(
  input: z.input<typeof setStatusSchema>
): Promise<GenericResult> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = setStatusSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid status payload." };

  const supabase = await createServerClient();
  const patch: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.status === "running") patch.started_at = new Date().toISOString();
  if (
    parsed.data.status === "succeeded" ||
    parsed.data.status === "failed" ||
    parsed.data.status === "cancelled" ||
    parsed.data.status === "partial"
  )
    patch.ended_at = new Date().toISOString();
  if (parsed.data.error_message) patch.error_message = parsed.data.error_message;

  const { error } = await supabase
    .from("import_jobs")
    .update(patch)
    .eq("id", parsed.data.job_id)
    .eq("workspace_id", ctx.workspace.id);

  if (error) return { error: error.message };
  return { ok: true };
}

export async function getImportJob(id: string): Promise<ImportJobRow | null> {
  if (!supabaseConfigured()) return null;
  const ctx = await requireWorkspaceContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createServerClient();
  const { data } = await supabase
    .from("import_jobs")
    .select(
      "id,entity_type,source,status,total_rows,rows_succeeded,rows_failed,rows_skipped,column_mapping_json,error_message,started_at,ended_at,created_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id as string,
    entity_type: data.entity_type as string,
    source: data.source as ImportJobRow["source"],
    status: data.status as ImportStatus,
    total_rows: data.total_rows as number | null,
    rows_succeeded: data.rows_succeeded as number,
    rows_failed: data.rows_failed as number,
    rows_skipped: data.rows_skipped as number,
    column_mapping:
      (data.column_mapping_json as Record<string, string>) ?? {},
    error_message: (data.error_message as string | null) ?? null,
    started_at: (data.started_at as string | null) ?? null,
    ended_at: (data.ended_at as string | null) ?? null,
    created_at: data.created_at as string,
  };
}
