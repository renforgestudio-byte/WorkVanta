import { Wrench } from "lucide-react";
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
import { listMaintenance } from "@/lib/services/verticals";
import { createMaintenanceRequest } from "@/app/actions/real-estate";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Maintenance" };

interface Row {
  id: string;
  title: string;
  status: string;
  priority: string;
  reported_at: string;
  cost: number | null;
  property_name: string | null;
}

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = ((await searchParams) ?? {}) as Record<string, string | string[] | undefined>;
  const ctx = await requireWorkspaceContext();
  const rows = (await listMaintenance(ctx.workspace.id)) as unknown as Row[];

  const open = rows.filter((r) => r.status === "open").length;
  const inProgress = rows.filter((r) => r.status === "in_progress").length;
  const emergency = rows.filter((r) => r.priority === "emergency").length;
  const totalCost = rows.reduce((s, r) => s + Number(r.cost ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Request",
      sortable: true,
      sortValue: (r) => r.title,
      searchValue: (r) => `${r.title} ${r.property_name ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span>,
    },
    {
      key: "property_name",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.property_name ?? "",
      cell: (r) => r.property_name ?? "—",
    },
    {
      key: "priority",
      header: "Priority",
      sortable: true,
      sortValue: (r) => r.priority,
      cell: (r) => <Badge tone={r.priority === "emergency" ? "red" : r.priority === "high" ? "amber" : "slate"}>{r.priority}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "open" ? "amber" : "blue"}>{r.status.replace(/_/g, " ")}</Badge>,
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
      title="Maintenance"
      subtitle="Repair and maintenance requests across your portfolio."
      actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New request</a>}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open" value={formatNumber(open)} icon={<Wrench className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="In Progress" value={formatNumber(inProgress)} icon={<Wrench className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Emergency" value={formatNumber(emergency)} icon={<Wrench className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
        <MetricCard label="Total Cost" value={formatCurrency(totalCost)} icon={<Wrench className="h-4 w-4" />} iconBg="bg-violet-50 text-brand-violet" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by title or property…"
        pageSize={25}
        scope="properties-maintenance"
        empty={<EmptyState icon={<Wrench className="h-5 w-5" />} title="No maintenance requests" description="Log a request to track repairs from report to resolution." />}
      />
      <AdminDrawer match="1" paramName="new" title="New maintenance request" width="md">
        <AdminForm action={async (fd) => { "use server"; await createMaintenanceRequest(fd); }} submitLabel="Create request">
          <Field name="title" label="Title" required />
          <TextArea name="description" label="Description" />
          <Select name="priority" label="Priority" options={[
            { value: "low", label: "Low" },
            { value: "normal", label: "Normal" },
            { value: "high", label: "High" },
            { value: "emergency", label: "Emergency" },
          ]} defaultValue="normal" />
        </AdminForm>
      </AdminDrawer>
    </DashboardShell>
  );
}
