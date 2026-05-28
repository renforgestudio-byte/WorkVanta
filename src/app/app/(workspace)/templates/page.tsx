import { FileStack } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTemplates } from "@/lib/services";
import { upsertTemplate, deleteTemplate } from "@/app/actions/templates";

export const metadata = { title: "Templates" };

interface TemplateRow {
  id: string;
  kind: string;
  name: string;
  description: string | null;
  subject: string | null;
  status: string;
  usage_count: number;
  created_at: string;
}

const KINDS = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "message", label: "Message" },
  { value: "sop", label: "SOP" },
  { value: "document", label: "Document" },
  { value: "proposal", label: "Proposal" },
  { value: "contract", label: "Contract" },
  { value: "invoice", label: "Invoice" },
  { value: "generic", label: "Generic" },
];

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listTemplates(ctx.workspace.id)) as TemplateRow[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) ?? null : null;

  const columns: Column<TemplateRow>[] = [
    {
      key: "name",
      header: "Template",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.name}
        </a>
      ),
    },
    { key: "kind", header: "Type", cell: (r) => <Badge tone="slate">{r.kind}</Badge> },
    {
      key: "description",
      header: "Description",
      cell: (r) => <span className="line-clamp-1 text-sm text-brand-muted">{r.description ?? "—"}</span>,
    },
    { key: "usage_count", header: "Uses", cell: (r) => r.usage_count },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Templates"
        subtitle="Reusable email, SMS, document, and proposal templates."
        actions={
          <a href="?new=1" className="btn-primary h-9 px-3 text-sm">
            New template
          </a>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<FileStack className="h-5 w-5" />}
          title="No templates yet"
          description="Create reusable content your team can drop into emails, messages, proposals, and documents."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New template" width="lg">
        <TemplateForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer paramName="edit" match={editing.id} title={`Edit · ${editing.name}`} width="lg">
          <TemplateForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function TemplateForm({ row }: { row?: TemplateRow }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertTemplate} submitLabel={row ? "Save template" : "Create template"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <Field name="name" label="Name" required defaultValue={row?.name ?? ""} />
        <Select
          name="kind"
          label="Type"
          options={KINDS}
          defaultValue={row?.kind ?? "generic"}
        />
        <Field name="subject" label="Subject (email/message)" defaultValue={row?.subject ?? ""} />
        <TextArea
          name="description"
          label="Description"
          defaultValue={row?.description ?? ""}
        />
        <TextArea name="body" label="Body" rows={8} defaultValue={""} hint="Use {{variables}} for merge fields." />
        <Select
          name="status"
          label="Status"
          options={[
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
            { value: "archived", label: "Archived" },
          ]}
          defaultValue={row?.status ?? "draft"}
        />
      </AdminForm>
      {row ? (
        <form action={async (fd) => { "use server"; await deleteTemplate(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete template
          </button>
        </form>
      ) : null}
    </div>
  );
}
