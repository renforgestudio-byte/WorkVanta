import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { upsertTestimonial, deleteTestimonial } from "@/app/actions/admin/content";

export const metadata = { title: "Testimonials" };

interface Row {
  id: string;
  name: string;
  title: string | null;
  company: string | null;
  quote: string;
  avatar_url: string | null;
  logo_url: string | null;
  industry: string | null;
  sort_order: number;
  status: string;
}

export default async function AdminTestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("id, name, title, company, quote, avatar_url, logo_url, industry, sort_order, status")
    .order("sort_order");

  const rows = (data ?? []) as Row[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Name",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.name}
        </a>
      ),
    },
    {
      key: "company",
      header: "Company / role",
      cell: (r) => (
        <div className="text-sm">
          <div className="text-brand-ink">{r.company ?? "—"}</div>
          <div className="text-xs text-brand-muted">{r.title ?? ""}</div>
        </div>
      ),
    },
    {
      key: "quote",
      header: "Quote",
      cell: (r) => (
        <span className="line-clamp-2 text-sm text-brand-muted">
          &ldquo;{r.quote}&rdquo;
        </span>
      ),
    },
    { key: "industry", header: "Industry", cell: (r) => r.industry ?? "—" },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Testimonials"
        description="Used on home, pricing, and industry pages."
        createHref="?new=1"
        createLabel="New testimonial"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error.message}</div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No testimonials yet"
          description="Add your first customer quote."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New testimonial" width="md">
        <TestimonialForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer paramName="edit" match={editing.id} title={`Edit · ${editing.name}`} width="md">
          <TestimonialForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function TestimonialForm({ row }: { row?: Row }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertTestimonial} submitLabel={row ? "Save changes" : "Create"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <Field name="name" label="Name" required defaultValue={row?.name ?? ""} />
        <div className="grid grid-cols-2 gap-3">
          <Field name="title" label="Title / role" defaultValue={row?.title ?? ""} />
          <Field name="company" label="Company" defaultValue={row?.company ?? ""} />
        </div>
        <TextArea name="quote" label="Quote" required defaultValue={row?.quote ?? ""} rows={4} />
        <div className="grid grid-cols-2 gap-3">
          <Field name="avatar_url" label="Avatar URL" type="url" defaultValue={row?.avatar_url ?? ""} />
          <Field name="logo_url" label="Logo URL" type="url" defaultValue={row?.logo_url ?? ""} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field name="industry" label="Industry" defaultValue={row?.industry ?? ""} />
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
        <form action={async (fd) => { await deleteTestimonial(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete testimonial
          </button>
        </form>
      ) : null}
    </div>
  );
}
