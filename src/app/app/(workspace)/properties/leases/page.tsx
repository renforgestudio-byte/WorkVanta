import { FileText } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listLeases } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Leases" };

interface Row {
  id: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  monthly_rent: number;
  property_name: string | null;
  tenant_name: string | null;
}

export default async function LeasesPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listLeases(ctx.workspace.id)) as unknown as Row[];

  const active = rows.filter((r) => r.status === "active").length;
  const expiring = rows.filter((r) => {
    if (r.status !== "active" || !r.end_date) return false;
    const diff = new Date(r.end_date).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  }).length;
  const totalRent = rows.filter((r) => r.status === "active").reduce((s, r) => s + Number(r.monthly_rent), 0);

  const columns: Column<Row>[] = [
    {
      key: "tenant_name",
      header: "Tenant",
      sortable: true,
      sortValue: (r) => r.tenant_name ?? "",
      searchValue: (r) => `${r.tenant_name ?? ""} ${r.property_name ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.tenant_name ?? "—"}</span>,
    },
    {
      key: "property_name",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.property_name ?? "",
      cell: (r) => r.property_name ?? "—",
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "active" ? "green" : r.status === "expired" ? "amber" : "slate"}>{r.status}</Badge>,
    },
    {
      key: "monthly_rent",
      header: "Rent/mo",
      sortable: true,
      sortValue: (r) => Number(r.monthly_rent),
      align: "right",
      cell: (r) => formatCurrency(r.monthly_rent),
    },
    {
      key: "end_date",
      header: "Ends",
      sortable: true,
      sortValue: (r) => r.end_date ?? "",
      cell: (r) => (r.end_date ? new Date(r.end_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell title="Leases" subtitle="Active and historical lease agreements.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Active Leases" value={formatNumber(active)} icon={<FileText className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Expiring (30 days)" value={formatNumber(expiring)} icon={<FileText className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Monthly Rent" value={formatCurrency(totalRent)} hint="Active leases" icon={<FileText className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by tenant or property…"
        pageSize={25}
        scope="properties-leases"
        empty={<EmptyState icon={<FileText className="h-5 w-5" />} title="No leases yet" description="Create a lease to link a tenant to a unit and start tracking rent." />}
      />
    </DashboardShell>
  );
}
