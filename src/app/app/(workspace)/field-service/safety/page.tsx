import { HardHat, Shield } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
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

export default async function SafetyPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listSafetyIncidents(ctx.workspace.id)) as unknown as Row[];

  const open = rows.filter((r) => r.status !== "resolved").length;
  const critical = rows.filter((r) => r.severity === "critical" || r.severity === "major").length;
  const resolved = rows.filter((r) => r.status === "resolved").length;

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Incident",
      sortable: true,
      sortValue: (r) => r.title,
      searchValue: (r) => `${r.title} ${r.project_name ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span>,
    },
    {
      key: "project_name",
      header: "Project",
      sortable: true,
      sortValue: (r) => r.project_name ?? "",
      cell: (r) => r.project_name ?? "—",
    },
    {
      key: "severity",
      header: "Severity",
      sortable: true,
      sortValue: (r) => r.severity,
      cell: (r) => (
        <Badge tone={r.severity === "critical" || r.severity === "major" ? "red" : r.severity === "moderate" ? "amber" : "slate"}>
          {r.severity.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "resolved" ? "green" : "amber"}>{r.status}</Badge>,
    },
    {
      key: "occurred_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.occurred_at,
      cell: (r) => new Date(r.occurred_at).toLocaleDateString(),
    },
  ];

  return (
    <DashboardShell
      title="Safety"
      subtitle="Incident reports and safety logs."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Open Incidents" value={formatNumber(open)} icon={<Shield className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Critical / Major" value={formatNumber(critical)} icon={<HardHat className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
        <MetricCard label="Resolved" value={formatNumber(resolved)} icon={<Shield className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by incident or project…"
        pageSize={25}
        scope="field-service-safety"
        empty={
          <EmptyState
            icon={<HardHat className="h-5 w-5" />}
            title="No incidents logged"
            description="Record near-misses and incidents for OSHA-ready documentation."
          />
        }
      />
    </DashboardShell>
  );
}
