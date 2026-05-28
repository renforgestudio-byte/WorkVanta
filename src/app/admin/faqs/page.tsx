import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { upsertFaq, deleteFaq } from "@/app/actions/admin/content";

export const metadata = { title: "FAQs" };

interface Row {
  id: string;
  category: string;
  question: string;
  answer: string;
  sort_order: number;
  status: string;
}

export default async function AdminFaqsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("faqs")
    .select("id, category, question, answer, sort_order, status")
    .order("category")
    .order("sort_order");

  const rows = (data ?? []) as Row[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;

  const columns: Column<Row>[] = [
    {
      key: "question",
      header: "Question",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.question}
        </a>
      ),
    },
    { key: "category", header: "Category", cell: (r) => <Badge tone="slate">{r.category}</Badge> },
    {
      key: "answer",
      header: "Answer",
      cell: (r) => <span className="line-clamp-2 text-sm text-brand-muted">{r.answer}</span>,
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="FAQs"
        description="Used on home, pricing, contact, and industry pages."
        createHref="?new=1"
        createLabel="New FAQ"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error.message}</div>
      ) : rows.length === 0 ? (
        <EmptyState title="No FAQs yet" description="Add your first FAQ entry." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New FAQ">
        <FaqForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer paramName="edit" match={editing.id} title="Edit FAQ">
          <FaqForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function FaqForm({ row }: { row?: Row }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertFaq} submitLabel={row ? "Save changes" : "Create FAQ"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <Field name="category" label="Category" defaultValue={row?.category ?? "general"} />
        <Field name="question" label="Question" required defaultValue={row?.question ?? ""} />
        <TextArea name="answer" label="Answer" required defaultValue={row?.answer ?? ""} rows={6} />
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
        <form action={async (fd) => { await deleteFaq(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete FAQ
          </button>
        </form>
      ) : null}
    </div>
  );
}
