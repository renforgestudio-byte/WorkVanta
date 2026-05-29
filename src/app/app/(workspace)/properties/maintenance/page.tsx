import { Wrench } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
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

export default async function MaintenancePage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listMaintenance(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "title", header: "Request", cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span> },
    { key: "property_name", header: "Property", cell: (r) => r.property_name ?? "—" },
    { key: "priority", header: "Priority", cell: (r) => <Badge tone={r.priority === "emergency" ? "red" : r.priority === "high" ? "amber" : "slate"}>{r.priority}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "open" ? "amber" : "blue"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "cost", header: "Cost", cell: (r) => (r.cost ? formatCurrency(r.cost) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance"
        subtitle="Repair and maintenance requests across your portfolio."
        actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New request</a>}
      />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Wrench className="h-5 w-5" />} title="No maintenance requests" description="Log a request to track repairs from report to resolution." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New maintenance request" width="md">
        <AdminForm action={async (fd) => { "use server"; await createMaintenanceRequest(fd); }} submitLabel="Create request">
          <Field name="title" label="Title" required />
          <TextArea name="description" label="Description" />
          <Select
            name="priority"
            label="Priority"
            options={[
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
              { value: "emergency", label: "Emergency" },
            ]}
            defaultValue="normal"
          />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
