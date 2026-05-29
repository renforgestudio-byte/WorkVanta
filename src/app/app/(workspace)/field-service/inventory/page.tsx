import { Package } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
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

export default async function InventoryPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listInventory(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "name", header: "Item", cell: (r) => <span className="font-medium text-brand-ink">{r.name}</span> },
    { key: "sku", header: "SKU", cell: (r) => r.sku ?? "—" },
    { key: "quantity", header: "On hand", cell: (r) => (
      <span className={r.reorder_point !== null && r.quantity <= r.reorder_point ? "font-medium text-red-600" : "text-brand-ink"}>
        {r.quantity} {r.unit}
      </span>
    ) },
    { key: "category", header: "Category", cell: (r) => (r.category ? <Badge tone="slate">{r.category}</Badge> : "—") },
    { key: "unit_cost", header: "Unit cost", cell: (r) => (r.unit_cost ? formatCurrency(r.unit_cost) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Inventory" subtitle="Materials and stock levels." />
      {rows.length === 0 ? (
        <EmptyState icon={<Package className="h-5 w-5" />} title="No inventory yet" description="Track materials, stock levels, and reorder points." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
