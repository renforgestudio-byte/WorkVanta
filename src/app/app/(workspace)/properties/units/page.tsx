import { LayoutGrid } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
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

export default async function UnitsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listUnits(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "unit_number", header: "Unit", cell: (r) => <span className="font-medium text-brand-ink">{r.unit_number}</span> },
    { key: "property_name", header: "Property", cell: (r) => r.property_name ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "occupied" ? "green" : r.status === "vacant" ? "amber" : "slate"}>{r.status}</Badge> },
    { key: "beds", header: "Beds/Baths", cell: (r) => `${r.beds ?? "—"} / ${r.baths ?? "—"}` },
    { key: "market_rent", header: "Market rent", cell: (r) => (r.market_rent ? formatCurrency(r.market_rent) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Units" subtitle="Rentable units across your properties." />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="No units yet" description="Units are added from a property's detail page." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
