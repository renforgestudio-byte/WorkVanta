import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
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

export default async function LeasesPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listLeases(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "tenant_name", header: "Tenant", cell: (r) => <span className="font-medium text-brand-ink">{r.tenant_name ?? "—"}</span> },
    { key: "property_name", header: "Property", cell: (r) => r.property_name ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "active" ? "green" : r.status === "expired" ? "amber" : "slate"}>{r.status}</Badge> },
    { key: "monthly_rent", header: "Rent", cell: (r) => formatCurrency(r.monthly_rent) },
    { key: "end_date", header: "Ends", cell: (r) => (r.end_date ? new Date(r.end_date).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Leases" subtitle="Active and historical lease agreements." />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title="No leases yet" description="Create a lease to link a tenant to a unit and start tracking rent." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
