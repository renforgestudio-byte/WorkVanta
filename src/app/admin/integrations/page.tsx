import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Integration catalog" };

interface IntegrationRow {
  id: string;
  provider: string;
  name: string;
  category: string;
  description: string | null;
  logo_url: string | null;
  oauth_required: boolean;
  status: string;
  connectionCount?: number;
}

export default async function AdminIntegrationsPage() {
  const supabase = await createServerClient();
  const [catalog, connections] = await Promise.all([
    supabase
      .from("integrations")
      .select("id, provider, name, category, description, logo_url, oauth_required, status")
      .order("category")
      .order("name"),
    supabase.from("integration_connections").select("provider, status"),
  ]);

  const connectionsByProvider = (connections.data ?? []).reduce<
    Record<string, number>
  >((acc, c) => {
    const p = (c as { provider: string; status: string }).provider;
    if ((c as { status: string }).status === "connected") {
      acc[p] = (acc[p] ?? 0) + 1;
    }
    return acc;
  }, {});

  const rows: IntegrationRow[] = (catalog.data ?? []).map((c) => ({
    ...(c as IntegrationRow),
    connectionCount: connectionsByProvider[(c as { provider: string }).provider] ?? 0,
  }));

  const columns: Column<IntegrationRow>[] = [
    {
      key: "name",
      header: "Provider",
      cell: (r) => (
        <div>
          <div className="font-medium text-brand-ink">{r.name}</div>
          <div className="text-xs text-brand-muted">{r.provider}</div>
        </div>
      ),
    },
    { key: "category", header: "Category", cell: (r) => <Badge tone="slate">{r.category}</Badge> },
    {
      key: "oauth",
      header: "Setup",
      cell: (r) =>
        r.oauth_required ? <Badge tone="blue">OAuth</Badge> : <Badge tone="slate">API key</Badge>,
    },
    {
      key: "status",
      header: "Catalog status",
      cell: (r) => (
        <Badge tone={r.status === "connected" ? "green" : r.status === "error" ? "red" : "amber"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "active",
      header: "Active connections",
      cell: (r) => (r.connectionCount ?? 0).toLocaleString(),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Integration catalog"
        description="Platform metadata only. Per-workspace OAuth connections live inside each tenant under Settings → Integrations."
      />
      {catalog.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {catalog.error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No catalog providers"
          description="Provider catalog is seeded from migration 0007."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
