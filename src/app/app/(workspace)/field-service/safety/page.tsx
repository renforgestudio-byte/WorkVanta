import { HardHat } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listSafetyIncidents } from "@/lib/services/verticals";

export const metadata = { title: "Safety" };

interface Row {
  id: string;
  title: string;
  severity: string;
  status: string;
  occurred_at: string;
  project_name: string | null;
}

export default async function SafetyPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listSafetyIncidents(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "title", header: "Incident", cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span> },
    { key: "project_name", header: "Project", cell: (r) => r.project_name ?? "—" },
    { key: "severity", header: "Severity", cell: (r) => <Badge tone={r.severity === "critical" || r.severity === "major" ? "red" : r.severity === "moderate" ? "amber" : "slate"}>{r.severity.replace(/_/g, " ")}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "resolved" ? "green" : "amber"}>{r.status}</Badge> },
    { key: "occurred_at", header: "When", cell: (r) => new Date(r.occurred_at).toLocaleDateString() },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Safety" subtitle="Incident reports and safety logs." />
      {rows.length === 0 ? (
        <EmptyState icon={<HardHat className="h-5 w-5" />} title="No incidents logged" description="Record near-misses and incidents for OSHA-ready documentation." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
