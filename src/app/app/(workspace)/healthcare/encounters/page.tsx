import { Stethoscope } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listEncounters } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";

export const metadata = { title: "Encounters" };

interface Row {
  id: string;
  encounter_type: string;
  status: string;
  chief_complaint: string | null;
  occurred_at: string;
  patient_name: string | null;
}

export default async function EncountersPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listEncounters(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "encounter_list" });
  const columns: Column<Row>[] = [
    { key: "patient_name", header: "Patient", cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span> },
    { key: "chief_complaint", header: "Reason", cell: (r) => r.chief_complaint ?? r.encounter_type },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "signed" ? "green" : "slate"}>{r.status}</Badge> },
    { key: "occurred_at", header: "When", cell: (r) => new Date(r.occurred_at).toLocaleString() },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Encounters" subtitle="Clinical visit documentation. Access is audit-logged." />
      {rows.length === 0 ? (
        <EmptyState icon={<Stethoscope className="h-5 w-5" />} title="No encounters yet" description="Document patient visits with structured SOAP notes." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
