import { ClipboardList } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listWorkOrders } from "@/lib/services/verticals";
import { createWorkOrder } from "@/app/actions/field-service";

export const metadata = { title: "Work Orders" };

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

export default async function WorkOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = ((await searchParams) ?? {}) as Record<string, string | string[] | undefined>;
  const ctx = await requireWorkspaceContext();
  const rows = (await listWorkOrders(ctx.workspace.id)) as unknown as Row[];

  const open = rows.filter((r) => r.status !== "completed" && r.status !== "cancelled").length;
  const urgent = rows.filter((r) => r.priority === "urgent").length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const totalCost = rows.reduce((s, r) => s + Number(r.cost ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Work order",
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
        <Badge tone={r.status === "completed" ? "green" : r.status === "in_progress" ? "blue" : "slate"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "cost",
      header: "Cost",
      sortable: true,
      sortValue: (r) => Number(r.cost ?? 0),
      align: "right",
      cell: (r) => (r.cost ? formatCurrency(r.cost) : "—"),
    },
    {
      key: "scheduled_at",
      header: "Scheduled",
      sortable: true,
      sortValue: (r) => r.scheduled_at ?? "",
      cell: (r) => (r.scheduled_at ? new Date(r.scheduled_at).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Work Orders"
      subtitle="Jobs scheduled and dispatched to the field."
      actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New work order</a>}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open" value={formatNumber(open)} icon={<ClipboardList className="h-4 w-4" />} />
        <MetricCard label="Urgent" value={formatNumber(urgent)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
        <MetricCard label="Completed" value={formatNumber(completed)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Total Cost" value={formatCurrency(totalCost)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-violet-50 text-brand-violet" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search work orders…"
        pageSize={25}
        scope="field-service-work-orders"
        empty={
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No work orders yet"
            description="Create a work order to dispatch and track field jobs."
          />
        }
      />

      <AdminDrawer match="1" paramName="new" title="New work order" width="md">
        <AdminForm action={async (fd) => { "use server"; await createWorkOrder(fd); }} submitLabel="Create work order">
          <Field name="title" label="Title" required />
          <TextArea name="description" label="Description" />
          <Select name="priority" label="Priority" options={[
            { value: "low", label: "Low" },
            { value: "normal", label: "Normal" },
            { value: "high", label: "High" },
            { value: "urgent", label: "Urgent" },
          ]} defaultValue="normal" />
        </AdminForm>
      </AdminDrawer>
    </DashboardShell>
  );
}
