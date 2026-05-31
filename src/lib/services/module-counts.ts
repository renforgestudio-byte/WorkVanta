import "server-only";
import { createServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

type TableName = keyof Database["public"]["Tables"];

interface CountFilter {
  column: string;
  value: string | number | boolean | null;
}

interface WorkspaceTableCountOptions {
  filters?: CountFilter[];
  excludeDeleted?: boolean;
}

export interface WorkspaceTableCount {
  table: TableName;
  count: number | null;
  error: string | null;
}

export async function getWorkspaceTableCount(
  workspaceId: string,
  table: TableName,
  options: WorkspaceTableCountOptions = {}
): Promise<WorkspaceTableCount> {
  const supabase = await createServerClient();
  let query = supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);

  for (const filter of options.filters ?? []) {
    query =
      filter.value === null
        ? query.is(filter.column, null)
        : query.eq(filter.column, filter.value);
  }

  if (options.excludeDeleted) {
    query = query.is("deleted_at", null);
  }

  const { count, error } = await query;

  return {
    table,
    count: error ? null : count ?? 0,
    error: error?.message ?? null,
  };
}

export async function getWorkspaceTableCounts(
  workspaceId: string,
  specs: Array<{ key: string; table: TableName } & WorkspaceTableCountOptions>
) {
  const entries = await Promise.all(
    specs.map(async ({ key, table, ...options }) => [
      key,
      await getWorkspaceTableCount(workspaceId, table, options),
    ])
  );

  return Object.fromEntries(entries) as Record<string, WorkspaceTableCount>;
}
