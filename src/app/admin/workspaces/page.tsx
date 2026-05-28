import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Workspaces" };

interface WorkspaceRow {
  id: string;
  name: string;
  slug: string;
  industry: string;
  plan: string;
  created_at: string;
  member_count?: number;
}

export default async function AdminWorkspacesPage() {
  const supabase = await createServerClient();

  // Two queries: workspaces (super-admin RLS gives us all) and a member count
  // by workspace (grouped client-side because Supabase doesn't expose GROUP BY
  // via the REST API without an RPC).
  const [workspaces, members] = await Promise.all([
    supabase
      .from("workspaces")
      .select("id, name, slug, industry, plan, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("workspace_members").select("workspace_id"),
  ]);

  const memberCounts = (members.data ?? []).reduce<Record<string, number>>(
    (acc, m) => {
      const wid = (m as { workspace_id: string }).workspace_id;
      acc[wid] = (acc[wid] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const rows: WorkspaceRow[] = (workspaces.data ?? []).map((w) => ({
    ...(w as WorkspaceRow),
    member_count: memberCounts[(w as { id: string }).id] ?? 0,
  }));

  const columns: Column<WorkspaceRow>[] = [
    {
      key: "name",
      header: "Workspace",
      cell: (r) => (
        <div>
          <div className="font-medium text-brand-ink">{r.name}</div>
          <div className="text-xs text-brand-muted">/{r.slug}</div>
        </div>
      ),
    },
    { key: "industry", header: "Industry", cell: (r) => <Badge tone="slate">{r.industry}</Badge> },
    { key: "plan", header: "Plan", cell: (r) => <Badge tone="blue">{r.plan}</Badge> },
    {
      key: "members",
      header: "Members",
      cell: (r) => (r.member_count ?? 0).toString(),
    },
    {
      key: "created",
      header: "Created",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {new Date(r.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Workspaces"
        description="Every tenant on the platform. Editing tenant business records requires an explicit support workflow (not built in Phase 2 by design)."
      />
      {workspaces.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {workspaces.error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No workspaces yet" description="No tenants have signed up." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
