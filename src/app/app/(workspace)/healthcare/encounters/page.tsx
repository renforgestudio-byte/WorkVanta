import { Stethoscope } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listEncounters } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Encounters" };

interface Row {
  id: string;
  encounter_type: string;
  status: string;
  chief_complaint: string | null;
  occurred_at: string;
  patient_name: string | null;
}

export default async function EncountersPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listEncounters(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "encounter_list" });

  const signed = rows.filter((r) => r.status === "signed").length;
  const draft = rows.filter((r) => r.status === "draft" || r.status === "in_progress").length;

  const columns: Column<Row>[] = [
    {
      key: "patient_name",
      header: "Patient",
      sortable: true,
      sortValue: (r) => r.patient_name ?? "",
      searchValue: (r) => `${r.patient_name ?? ""} ${r.chief_complaint ?? ""} ${r.encounter_type}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span>,
    },
    {
      key: "chief_complaint",
      header: "Reason",
      cell: (r) => r.chief_complaint ?? r.encounter_type,
    },
    {
      key: "encounter_type",
      header: "Type",
      sortable: true,
      sortValue: (r) => r.encounter_type,
      cell: (r) => <Badge tone="slate">{r.encounter_type}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "signed" ? "green" : "slate"}>{r.status}</Badge>,
    },
    {
      key: "occurred_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.occurred_at,
      cell: (r) => new Date(r.occurred_at).toLocaleString(),
    },
  ];

  return (
    <DashboardShell
      title="Encounters"
      subtitle="Clinical visit documentation. Access is audit-logged."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total Encounters" value={formatNumber(rows.length)} icon={<Stethoscope className="h-4 w-4" />} />
        <MetricCard label="Signed" value={formatNumber(signed)} icon={<Stethoscope className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="In Progress" value={formatNumber(draft)} icon={<Stethoscope className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by patient, reason, type…"
        pageSize={25}
        scope="healthcare-encounters"
        empty={
          <EmptyState
            icon={<Stethoscope className="h-5 w-5" />}
            title="No encounters yet"
            description="Document patient visits with structured SOAP notes."
          />
        }
      />
    </DashboardShell>
  );
}
