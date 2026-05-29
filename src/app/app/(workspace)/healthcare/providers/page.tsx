import { Stethoscope } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listProviders } from "@/lib/services/verticals";

export const metadata = { title: "Providers" };

interface Row {
  id: string;
  full_name: string;
  credentials: string | null;
  specialty: string | null;
  npi: string | null;
  active: boolean;
}

export default async function ProvidersPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listProviders(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "full_name", header: "Provider", cell: (r) => <span className="font-medium text-brand-ink">{r.full_name}{r.credentials ? `, ${r.credentials}` : ""}</span> },
    { key: "specialty", header: "Specialty", cell: (r) => r.specialty ?? "—" },
    { key: "npi", header: "NPI", cell: (r) => r.npi ?? "—" },
    { key: "active", header: "Status", cell: (r) => <Badge tone={r.active ? "green" : "slate"}>{r.active ? "Active" : "Inactive"}</Badge> },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Providers" subtitle="Clinicians and care staff." />
      {rows.length === 0 ? (
        <EmptyState icon={<Stethoscope className="h-5 w-5" />} title="No providers yet" description="Add providers to assign them to appointments and encounters." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
