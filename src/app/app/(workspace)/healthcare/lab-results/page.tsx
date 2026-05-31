import { FlaskConical } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listLabResults } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Lab Results" };

interface Row {
  id: string;
  panel_name: string;
  status: string;
  result_value: string | null;
  resulted_at: string | null;
  patient_name: string | null;
}

export default async function LabResultsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listLabResults(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "lab_result_list" });

  const abnormal = rows.filter((r) => r.status === "abnormal").length;
  const resulted = rows.filter((r) => r.status === "resulted" || r.status === "reviewed").length;
  const pending = rows.filter((r) => r.status === "ordered" || r.status === "pending").length;

  const columns: Column<Row>[] = [
    {
      key: "patient_name",
      header: "Patient",
      sortable: true,
      sortValue: (r) => r.patient_name ?? "",
      searchValue: (r) => `${r.patient_name ?? ""} ${r.panel_name}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span>,
    },
    {
      key: "panel_name",
      header: "Panel",
      sortable: true,
      sortValue: (r) => r.panel_name,
      cell: (r) => r.panel_name,
    },
    {
      key: "result_value",
      header: "Result",
      cell: (r) => r.result_value ?? "—",
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "abnormal" ? "red" : r.status === "resulted" || r.status === "reviewed" ? "green" : "slate"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "resulted_at",
      header: "Resulted",
      sortable: true,
      sortValue: (r) => r.resulted_at ?? "",
      cell: (r) => (r.resulted_at ? new Date(r.resulted_at).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Lab Results"
      subtitle="Diagnostic results. Access is audit-logged."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Abnormal" value={formatNumber(abnormal)} icon={<FlaskConical className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
        <MetricCard label="Resulted" value={formatNumber(resulted)} icon={<FlaskConical className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Pending" value={formatNumber(pending)} icon={<FlaskConical className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by patient or panel…"
        pageSize={25}
        scope="healthcare-lab-results"
        empty={
          <EmptyState
            icon={<FlaskConical className="h-5 w-5" />}
            title="No lab results yet"
            description="Order and review diagnostic panels per patient."
          />
        }
      />
    </DashboardShell>
  );
}
