import { Hammer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listProjects } from "@/lib/services/verticals";
import { createProject } from "@/app/actions/field-service";

export const metadata = { title: "Projects" };

interface Row {
  id: string;
  name: string;
  status: string;
  budget: number | null;
  due_date: string | null;
  progress: number;
  client_name: string | null;
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listProjects(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "name", header: "Project", cell: (r) => <span className="font-medium text-brand-ink">{r.name}</span> },
    { key: "client_name", header: "Client", cell: (r) => r.client_name ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "active" ? "blue" : "slate"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "progress", header: "Progress", cell: (r) => `${r.progress}%` },
    { key: "budget", header: "Budget", cell: (r) => (r.budget ? formatCurrency(r.budget) : "—") },
    { key: "due_date", header: "Due", cell: (r) => (r.due_date ? new Date(r.due_date).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Projects" subtitle="Field service and construction projects." actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New project</a>} />
      {rows.length === 0 ? (
        <EmptyState icon={<Hammer className="h-5 w-5" />} title="No projects yet" description="Create a project to track work orders, estimates, and progress." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New project" width="md">
        <AdminForm action={async (fd) => { "use server"; await createProject(fd); }} submitLabel="Create project">
          <Field name="name" label="Project name" required />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select name="status" label="Status" options={[{ value: "planning", label: "Planning" }, { value: "active", label: "Active" }, { value: "on_hold", label: "On hold" }, { value: "completed", label: "Completed" }]} defaultValue="planning" />
            <Field name="budget" label="Budget" type="number" />
          </div>
          <Field name="due_date" label="Due date" type="date" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
