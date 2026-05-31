import { Package } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listInventory } from "@/lib/services/verticals";

export const metadata = { title: "Inventory" };

interface Row {
  id: string;
  sku: string | null;
  name: string;
  category: string | null;
  quantity: number;
  unit: string;
  reorder_point: number | null;
  unit_cost: number | null;
}

export default async function InventoryPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listInventory(ctx.workspace.id)) as Row[];

  const lowStock = rows.filter((r) => r.reorder_point !== null && r.quantity <= r.reorder_point).length;
  const totalValue = rows.reduce((s, r) => s + (r.quantity * Number(r.unit_cost ?? 0)), 0);

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Item",
      sortable: true,
      sortValue: (r) => r.name,
      searchValue: (r) => `${r.name} ${r.sku ?? ""} ${r.category ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.name}</span>,
    },
    {
      key: "sku",
      header: "SKU",
      cell: (r) => r.sku ?? "—",
    },
    {
      key: "quantity",
      header: "On hand",
      sortable: true,
      sortValue: (r) => r.quantity,
      cell: (r) => (
        <span className={r.reorder_point !== null && r.quantity <= r.reorder_point ? "font-medium text-red-600" : "text-brand-ink"}>
          {r.quantity} {r.unit}
        </span>
      ),
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      sortValue: (r) => r.category ?? "",
      cell: (r) => (r.category ? <Badge tone="slate">{r.category}</Badge> : "—"),
    },
    {
      key: "unit_cost",
      header: "Unit cost",
      sortable: true,
      sortValue: (r) => Number(r.unit_cost ?? 0),
      align: "right",
      cell: (r) => (r.unit_cost ? formatCurrency(r.unit_cost) : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Inventory"
      subtitle="Materials and stock levels."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Items" value={formatNumber(rows.length)} icon={<Package className="h-4 w-4" />} />
        <MetricCard label="Low Stock" value={formatNumber(lowStock)} hint="At or below reorder point" icon={<Package className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
        <MetricCard label="Inventory Value" value={formatCurrency(totalValue)} icon={<Package className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, SKU, category…"
        pageSize={25}
        scope="field-service-inventory"
        empty={
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="No inventory yet"
            description="Track materials, stock levels, and reorder points."
          />
        }
      />
    </DashboardShell>
  );
}
