import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { upsertIndustry, deleteIndustry } from "@/app/actions/admin/content";

export const metadata = { title: "Industry pages" };

interface Row {
  id: string;
  industry_key: string;
  title: string;
  tagline: string | null;
  hero_image_url: string | null;
  modules_json: string[];
  benefits_json: string[];
  compliance_notes: string | null;
  sort_order: number;
  status: string;
}

export default async function AdminIndustriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("industry_solutions")
    .select(
      "id, industry_key, title, tagline, hero_image_url, modules_json, benefits_json, compliance_notes, sort_order, status"
    )
    .order("sort_order");

  const rows = (data ?? []) as Row[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Industry",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.title}
        </a>
      ),
    },
    {
      key: "key",
      header: "Key",
      cell: (r) => <span className="text-xs text-brand-muted">{r.industry_key}</span>,
    },
    {
      key: "modules",
      header: "Modules",
      cell: (r) => <span className="text-xs">{r.modules_json.length}</span>,
    },
    {
      key: "benefits",
      header: "Benefits",
      cell: (r) => <span className="text-xs">{r.benefits_json.length}</span>,
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Industry pages"
        description="Vertical solution pages rendered at /solutions/[industry]."
        createHref="?new=1"
        createLabel="New industry"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error.message}</div>
      ) : rows.length === 0 ? (
        <EmptyState title="No industry pages yet" description="Seed via migration 0012." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New industry" width="lg">
        <IndustryForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer paramName="edit" match={editing.id} title={`Edit · ${editing.title}`} width="lg">
          <IndustryForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function IndustryForm({ row }: { row?: Row }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertIndustry} submitLabel={row ? "Save changes" : "Create"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <div className="grid grid-cols-2 gap-3">
          <Field
            name="industry_key"
            label="Industry key"
            required
            defaultValue={row?.industry_key ?? ""}
            hint="e.g. real_estate, contractor"
          />
          <Field name="title" label="Title" required defaultValue={row?.title ?? ""} />
        </div>
        <TextArea name="tagline" label="Tagline" defaultValue={row?.tagline ?? ""} />
        <Field
          name="hero_image_url"
          label="Hero image URL"
          type="url"
          defaultValue={row?.hero_image_url ?? ""}
        />
        <TextArea
          name="modules_json"
          label="Modules (one per line)"
          defaultValue={(row?.modules_json ?? []).join("\n")}
          rows={5}
        />
        <TextArea
          name="benefits_json"
          label="Benefits (one per line)"
          defaultValue={(row?.benefits_json ?? []).join("\n")}
          rows={5}
        />
        <TextArea
          name="compliance_notes"
          label="Compliance notes"
          defaultValue={row?.compliance_notes ?? ""}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            name="sort_order"
            type="number"
            label="Sort order"
            defaultValue={(row?.sort_order ?? 0).toString()}
          />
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
        </div>
      </AdminForm>
      {row ? (
        <form action={async (fd) => { await deleteIndustry(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete industry
          </button>
        </form>
      ) : null}
    </div>
  );
}
