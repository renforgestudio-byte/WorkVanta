import Link from "next/link";
import { UserRound, Users } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPatients } from "@/lib/services/verticals";
import { formatNumber } from "@/lib/utils";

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

export default async function PatientsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listPatients(ctx.workspace.id)) as Row[];

  const active = rows.filter((r) => r.status === "active").length;
  const inactive = rows.filter((r) => r.status === "inactive").length;

  const columns: Column<Row>[] = [
    {
      key: "last_name",
      header: "Patient",
      sortable: true,
      sortValue: (r) => `${r.last_name}, ${r.first_name}`,
      searchValue: (r) => `${r.last_name} ${r.first_name} ${r.mrn ?? ""} ${r.phone ?? ""}`,
      cell: (r) => (
        <Link href={`/app/healthcare/patients/${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.last_name}, {r.first_name}
        </Link>
      ),
    },
    { key: "mrn", header: "MRN", sortable: true, sortValue: (r) => r.mrn ?? "", cell: (r) => r.mrn ?? "—" },
    {
      key: "date_of_birth",
      header: "DOB",
      sortable: true,
      sortValue: (r) => r.date_of_birth ?? "",
      cell: (r) => (r.date_of_birth ? new Date(r.date_of_birth).toLocaleDateString() : "—"),
    },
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
    <DashboardShell
      title="Patients"
      subtitle="Patient roster. Access is audit-logged."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Patients" value={formatNumber(rows.length)} icon={<Users className="h-4 w-4" />} />
        <MetricCard label="Active" value={formatNumber(active)} icon={<UserRound className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Inactive" value={formatNumber(inactive)} icon={<UserRound className="h-4 w-4" />} iconBg="bg-slate-100 text-brand-muted" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, MRN, phone…"
        pageSize={25}
        scope="healthcare-patients"
        empty={
          <EmptyState
            icon={<UserRound className="h-5 w-5" />}
            title="No patients yet"
            description="Add patients to manage appointments, encounters, care plans, and labs."
          />
        }
      />
    </DashboardShell>
  );
}
