import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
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

export default async function TenantsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listTenants(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "full_name", header: "Tenant", cell: (r) => <span className="font-medium text-brand-ink">{r.full_name}</span> },
    { key: "email", header: "Email", cell: (r) => r.email ?? "—" },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "active" ? "green" : "slate"}>{r.status}</Badge> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Tenants" subtitle="People renting your units." />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No tenants yet" description="Tenants are linked to leases as you create them." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
