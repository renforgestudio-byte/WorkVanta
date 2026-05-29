import { FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listLabResults } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";

export const metadata = { title: "Lab Results" };

interface Row {
  id: string;
  panel_name: string;
  status: string;
  result_value: string | null;
  resulted_at: string | null;
  patient_name: string | null;
}

export default async function LabResultsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listLabResults(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "lab_result_list" });
  const columns: Column<Row>[] = [
    { key: "patient_name", header: "Patient", cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span> },
    { key: "panel_name", header: "Panel", cell: (r) => r.panel_name },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "abnormal" ? "red" : r.status === "resulted" || r.status === "reviewed" ? "green" : "slate"}>{r.status}</Badge> },
    { key: "resulted_at", header: "Resulted", cell: (r) => (r.resulted_at ? new Date(r.resulted_at).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Lab Results" subtitle="Diagnostic results. Access is audit-logged." />
      {rows.length === 0 ? (
        <EmptyState icon={<FlaskConical className="h-5 w-5" />} title="No lab results yet" description="Order and review diagnostic panels per patient." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
