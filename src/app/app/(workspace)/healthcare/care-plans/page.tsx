import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCarePlans } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";

export const metadata = { title: "Care Plans" };

interface Row {
  id: string;
  title: string;
  status: string;
  review_date: string | null;
  patient_name: string | null;
}

export default async function CarePlansPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCarePlans(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "care_plan_list" });
  const columns: Column<Row>[] = [
    { key: "patient_name", header: "Patient", cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span> },
    { key: "title", header: "Care plan", cell: (r) => r.title },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "active" ? "green" : r.status === "completed" ? "blue" : "slate"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "review_date", header: "Review", cell: (r) => (r.review_date ? new Date(r.review_date).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Care Plans" subtitle="Patient care plans and goals. Access is audit-logged." />
      {rows.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No care plans yet" description="Build care plans with goals, tasks, and review dates." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
