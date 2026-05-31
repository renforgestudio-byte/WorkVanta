import { Users } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTenants } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Tenants" };

interface Row {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  status: string;
}

export default async function TenantsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listTenants(ctx.workspace.id)) as Row[];

  const active = rows.filter((r) => r.status === "active").length;
  const inactive = rows.filter((r) => r.status !== "active").length;

  const columns: Column<Row>[] = [
    {
      key: "full_name",
      header: "Tenant",
      sortable: true,
      sortValue: (r) => r.full_name,
      searchValue: (r) => `${r.full_name} ${r.email ?? ""} ${r.phone ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.full_name}</span>,
    },
    { key: "email", header: "Email", cell: (r) => r.email ?? "—" },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "active" ? "green" : "slate"}>{r.status}</Badge>,
    },
  ];

  return (
    <DashboardShell title="Tenants" subtitle="People renting your units.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Tenants" value={formatNumber(rows.length)} icon={<Users className="h-4 w-4" />} />
        <MetricCard label="Active" value={formatNumber(active)} icon={<Users className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Inactive" value={formatNumber(inactive)} icon={<Users className="h-4 w-4" />} iconBg="bg-slate-100 text-brand-muted" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, email, phone…"
        pageSize={25}
        scope="properties-tenants"
        empty={<EmptyState icon={<Users className="h-5 w-5" />} title="No tenants yet" description="Tenants are linked to leases as you create them." />}
      />
    </DashboardShell>
  );
}
