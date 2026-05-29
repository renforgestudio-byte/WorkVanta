import { Briefcase } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listWorkOrders } from "@/lib/services/verticals";

export const metadata = { title: "Field Jobs" };

interface Row {
  id: string;
  number: string | null;
  title: string;
  status: string;
  priority: string;
  scheduled_at: string | null;
  cost: number | null;
  project_name: string | null;
}

export default async function FieldJobsPage() {
  const ctx = await requireWorkspaceContext();
  const all = (await listWorkOrders(ctx.workspace.id)) as unknown as Row[];

  const rows = all.filter((r) => r.status === "in_progress" || r.status === "dispatched" || r.status === "scheduled" || r.status === "open");

  const inProgress = rows.filter((r) => r.status === "in_progress").length;
  const scheduled = rows.filter((r) => r.status === "scheduled" || r.status === "open").length;
  const urgent = rows.filter((r) => r.priority === "urgent").length;
  const totalCost = rows.reduce((s, r) => s + Number(r.cost ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Job",
      sortable: true,
      sortValue: (r) => r.title,
      searchValue: (r) => `${r.title} ${r.project_name ?? ""} ${r.number ?? ""}`,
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
      key: "priority",
      header: "Priority",
      sortable: true,
      sortValue: (r) => r.priority,
      cell: (r) => (
        <Badge tone={r.priority === "urgent" ? "red" : r.priority === "high" ? "amber" : "slate"}>
          {r.priority}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "in_progress" ? "blue" : "slate"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "scheduled_at",
      header: "Scheduled",
      sortable: true,
      sortValue: (r) => r.scheduled_at ?? "",
      cell: (r) => (r.scheduled_at ? new Date(r.scheduled_at).toLocaleDateString() : "—"),
    },
    {
      key: "cost",
      header: "Cost",
      sortable: true,
      sortValue: (r) => Number(r.cost ?? 0),
      align: "right",
      cell: (r) => (r.cost ? formatCurrency(r.cost) : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Field Jobs"
      subtitle="Active and dispatched jobs in the field."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active Jobs" value={formatNumber(rows.length)} icon={<Briefcase className="h-4 w-4" />} />
        <MetricCard label="In Progress" value={formatNumber(inProgress)} icon={<Briefcase className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Scheduled" value={formatNumber(scheduled)} icon={<Briefcase className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Urgent" value={formatNumber(urgent)} icon={<Briefcase className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search field jobs…"
        pageSize={25}
        scope="field-service-field-jobs"
        empty={
          <EmptyState
            icon={<Briefcase className="h-5 w-5" />}
            title="No active field jobs"
            description="Field jobs show here when work orders are dispatched or in progress."
          />
        }
      />
    </DashboardShell>
  );
}
