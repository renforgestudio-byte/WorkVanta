import { LifeBuoy } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listServiceRequests } from "@/lib/services/verticals";
import { createServiceRequest } from "@/app/actions/local-business";

export const metadata = { title: "Service Requests" };

interface Row {
  id: string;
  title: string;
  channel: string;
  priority: string;
  status: string;
  created_at: string;
}

export default async function ServiceRequestsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listServiceRequests(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "title", header: "Request", cell: (r) => <span className="font-medium text-brand-ink">{r.title}</span> },
    { key: "channel", header: "Channel", cell: (r) => <Badge tone="slate">{r.channel}</Badge> },
    { key: "priority", header: "Priority", cell: (r) => <Badge tone={r.priority === "urgent" ? "red" : r.priority === "high" ? "amber" : "slate"}>{r.priority}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "resolved" || r.status === "closed" ? "green" : r.status === "in_progress" ? "blue" : "amber"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "created_at", header: "Opened", cell: (r) => new Date(r.created_at).toLocaleDateString() },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Service Requests" subtitle="Customer service tickets." actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New request</a>} />
      {rows.length === 0 ? (
        <EmptyState icon={<LifeBuoy className="h-5 w-5" />} title="No service requests" description="Track customer service tickets from open to resolved." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New service request" width="md">
        <AdminForm action={async (fd) => { "use server"; await createServiceRequest(fd); }} submitLabel="Create request">
          <Field name="title" label="Title" required />
          <TextArea name="description" label="Description" />
          <Select name="priority" label="Priority" options={[{ value: "low", label: "Low" }, { value: "normal", label: "Normal" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }]} defaultValue="normal" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
