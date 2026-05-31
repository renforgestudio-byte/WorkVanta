import { HeartPulse, Stethoscope } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listProviders } from "@/lib/services/verticals";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Providers" };

interface Row {
  id: string;
  full_name: string;
  credentials: string | null;
  specialty: string | null;
  npi: string | null;
  active: boolean;
}

export default async function ProvidersPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listProviders(ctx.workspace.id)) as Row[];

  const active = rows.filter((r) => r.active).length;
  const inactive = rows.filter((r) => !r.active).length;

  const columns: Column<Row>[] = [
    {
      key: "full_name",
      header: "Provider",
      sortable: true,
      sortValue: (r) => r.full_name,
      searchValue: (r) => `${r.full_name} ${r.credentials ?? ""} ${r.specialty ?? ""} ${r.npi ?? ""}`,
      cell: (r) => (
        <span className="font-medium text-brand-ink">
          {r.full_name}{r.credentials ? `, ${r.credentials}` : ""}
        </span>
      ),
    },
    {
      key: "specialty",
      header: "Specialty",
      sortable: true,
      sortValue: (r) => r.specialty ?? "",
      cell: (r) => r.specialty ?? "—",
    },
    {
      key: "npi",
      header: "NPI",
      cell: (r) => r.npi ?? "—",
    },
    {
      key: "active",
      header: "Status",
      sortable: true,
      sortValue: (r) => (r.active ? "active" : "inactive"),
      cell: (r) => <Badge tone={r.active ? "green" : "slate"}>{r.active ? "Active" : "Inactive"}</Badge>,
    },
  ];

  return (
    <DashboardShell
      title="Providers"
      subtitle="Clinicians and care staff."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Providers" value={formatNumber(rows.length)} icon={<HeartPulse className="h-4 w-4" />} />
        <MetricCard label="Active" value={formatNumber(active)} icon={<Stethoscope className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Inactive" value={formatNumber(inactive)} icon={<Stethoscope className="h-4 w-4" />} iconBg="bg-slate-100 text-brand-muted" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, specialty, NPI…"
        pageSize={25}
        scope="healthcare-providers"
        empty={
          <EmptyState
            icon={<Stethoscope className="h-5 w-5" />}
            title="No providers yet"
            description="Add providers to assign them to appointments and encounters."
          />
        }
      />
    </DashboardShell>
  );
}
