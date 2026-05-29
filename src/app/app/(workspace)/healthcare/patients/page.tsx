import Link from "next/link";
import { UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPatients } from "@/lib/services/verticals";

export const metadata = { title: "Patients" };

interface Row {
  id: string;
  mrn: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  status: string;
  phone: string | null;
}

export default async function PatientsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listPatients(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    {
      key: "last_name",
      header: "Patient",
      cell: (r) => (
        <Link href={`/app/healthcare/patients/${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.last_name}, {r.first_name}
        </Link>
      ),
    },
    { key: "mrn", header: "MRN", cell: (r) => r.mrn ?? "—" },
    { key: "date_of_birth", header: "DOB", cell: (r) => (r.date_of_birth ? new Date(r.date_of_birth).toLocaleDateString() : "—") },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "active" ? "green" : "slate"}>{r.status}</Badge> },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Patients" subtitle="Patient roster. Access is audit-logged." />
      {rows.length === 0 ? (
        <EmptyState icon={<UserRound className="h-5 w-5" />} title="No patients yet" description="Add patients to manage appointments, encounters, care plans, and labs." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
