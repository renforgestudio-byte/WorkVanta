import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";

export const metadata = { title: "Audit log" };

interface AuditRow {
  id: string;
  workspace_id: string | null;
  actor_id: string | null;
  action: string;
  resource: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

const PAGE_SIZE = 50;

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();

  const pageRaw = Number(sp.page ?? "1");
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data, count, error } = await supabase
    .from("audit_logs")
    .select("id, workspace_id, actor_id, action, resource, metadata, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  const rows = (data ?? []) as AuditRow[];
  const total = count ?? 0;

  const columns: Column<AuditRow>[] = [
    {
      key: "time",
      header: "When",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {new Date(r.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (r) => <span className="font-medium text-brand-ink">{r.action}</span>,
    },
    {
      key: "resource",
      header: "Resource",
      cell: (r) => <span className="text-xs text-brand-muted">{r.resource ?? "—"}</span>,
    },
    {
      key: "scope",
      header: "Scope",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.workspace_id ? `workspace:${r.workspace_id.slice(0, 8)}` : "platform"}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.actor_id ? r.actor_id.slice(0, 8) : "system"}
        </span>
      ),
    },
    {
      key: "metadata",
      header: "Metadata",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.metadata && Object.keys(r.metadata).length > 0
            ? Object.entries(r.metadata)
                .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
                .slice(0, 2)
                .join(", ")
            : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit log"
        description="Every important action across every tenant + platform. Sourced from the audit_logs table."
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No audit events yet"
          description="Audit log entries are written by server actions. Try editing a CMS page or pricing plan to see entries appear."
        />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
          <Pagination total={total} pageSize={PAGE_SIZE} />
        </>
      )}
    </div>
  );
}
