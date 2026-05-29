import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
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

export default async function WorkOrdersPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listWorkOrders(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "title", header: "Work order", cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span> },
    { key: "project_name", header: "Project", cell: (r) => r.project_name ?? "—" },
    { key: "priority", header: "Priority", cell: (r) => <Badge tone={r.priority === "urgent" ? "red" : r.priority === "high" ? "amber" : "slate"}>{r.priority}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "in_progress" ? "blue" : "slate"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "cost", header: "Cost", cell: (r) => (r.cost ? formatCurrency(r.cost) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Work Orders" subtitle="Jobs scheduled and dispatched to the field." actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New work order</a>} />
      {rows.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No work orders yet" description="Create a work order to dispatch and track field jobs." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New work order" width="md">
        <AdminForm action={async (fd) => { "use server"; await createWorkOrder(fd); }} submitLabel="Create work order">
          <Field name="title" label="Title" required />
          <TextArea name="description" label="Description" />
          <Select name="priority" label="Priority" options={[{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }]} defaultValue="normal" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
