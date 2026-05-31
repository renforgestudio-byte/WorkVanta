import { LayoutGrid } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listUnits } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Units" };

interface Row {
  id: string;
  unit_number: string;
  status: string;
  beds: number | null;
  baths: number | null;
  market_rent: number | null;
  property_name: string | null;
}

export default async function UnitsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listUnits(ctx.workspace.id)) as unknown as Row[];

  const occupied = rows.filter((r) => r.status === "occupied").length;
  const vacant = rows.filter((r) => r.status === "vacant").length;
  const totalRent = rows.reduce((s, r) => s + Number(r.market_rent ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "unit_number",
      header: "Unit",
      sortable: true,
      sortValue: (r) => r.unit_number,
      searchValue: (r) => `${r.unit_number} ${r.property_name ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.unit_number}</span>,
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
      cell: (r) => <Badge tone={r.status === "occupied" ? "green" : r.status === "vacant" ? "amber" : "slate"}>{r.status}</Badge>,
    },
    {
      key: "beds",
      header: "Beds/Baths",
      cell: (r) => `${r.beds ?? "—"} / ${r.baths ?? "—"}`,
    },
    {
      key: "market_rent",
      header: "Market rent",
      sortable: true,
      sortValue: (r) => Number(r.market_rent ?? 0),
      align: "right",
      cell: (r) => (r.market_rent ? formatCurrency(r.market_rent) : "—"),
    },
  ];

  return (
    <DashboardShell title="Units" subtitle="Rentable units across your properties.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Occupied" value={formatNumber(occupied)} icon={<LayoutGrid className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Vacant" value={formatNumber(vacant)} icon={<LayoutGrid className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Total Market Rent" value={formatCurrency(totalRent)} icon={<LayoutGrid className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by unit or property…"
        pageSize={25}
        scope="properties-units"
        empty={<EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="No units yet" description="Units are added from a property's detail page." />}
      />
    </DashboardShell>
  );
}
