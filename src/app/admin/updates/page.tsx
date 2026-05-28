import Link from "next/link";
import { Pin } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select, Checkbox } from "@/components/ui/form-field";
import { PublishConfirmModal } from "@/components/shared/publish-confirm-modal";
import { upsertUpdate, deleteUpdate } from "@/app/actions/admin/content";
import { publishUpdate, unpublishUpdate } from "@/app/actions/admin/publish";

export const metadata = { title: "Updates" };

interface UpdateRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  category: string;
  severity: "info" | "warning" | "critical";
  audience: string;
  publish_date: string | null;
  pinned: boolean;
  status: string;
}

export default async function AdminUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("platform_updates")
    .select("id, slug, title, body, category, severity, audience, publish_date, pinned, status")
    .order("pinned", { ascending: false })
    .order("publish_date", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as UpdateRow[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;

  const columns: Column<UpdateRow>[] = [
    {
      key: "title",
      header: "Title",
      cell: (r) => (
        <div className="flex items-center gap-2">
          {r.pinned ? <Pin className="h-3 w-3 text-amber-600" /> : null}
          <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
            {r.title}
          </a>
        </div>
      ),
    },
    { key: "category", header: "Category", cell: (r) => <Badge tone="slate">{r.category}</Badge> },
    {
      key: "severity",
      header: "Severity",
      cell: (r) => (
        <Badge tone={r.severity === "critical" ? "red" : r.severity === "warning" ? "amber" : "blue"}>
          {r.severity}
        </Badge>
      ),
    },
    { key: "audience", header: "Audience", cell: (r) => r.audience },
    {
      key: "publish_date",
      header: "Publish date",
      cell: (r) => (r.publish_date ? new Date(r.publish_date).toLocaleDateString() : "—"),
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
    {
      key: "_actions",
      header: "",
      cell: (r) =>
        r.status === "published" ? (
          <Link
            href={`?unpublish=${r.id}`}
            replace
            scroll={false}
            className="text-xs font-medium text-amber-700 hover:underline"
          >
            Unpublish
          </Link>
        ) : (
          <Link
            href={`?publish=${r.id}`}
            replace
            scroll={false}
            className="text-xs font-medium text-brand-violet hover:underline"
          >
            Publish
          </Link>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Updates / News"
        description="Release notes, announcements, and maintenance notices for /updates and in-app."
        createHref="?new=1"
        createLabel="New update"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error.message}</div>
      ) : rows.length === 0 ? (
        <EmptyState title="No updates yet" description="Publish your first changelog entry." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New update" width="lg">
        <UpdateForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer paramName="edit" match={editing.id} title={`Edit · ${editing.title}`} width="lg">
          <UpdateForm row={editing} />
        </AdminDrawer>
      ) : null}

      {rows.map((r) => (
        <span key={`pub-${r.id}`}>
          <PublishConfirmModal
            id={r.id}
            mode="publish"
            resourceLabel={`The update "${r.title}"`}
          >
            <form
              action={async (fd) => {
                "use server";
                await publishUpdate(fd);
              }}
              className="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={r.id} />
              <Link
                href="?"
                replace
                scroll={false}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button type="submit" className="btn-primary h-9 px-4 text-sm">
                Publish
              </button>
            </form>
          </PublishConfirmModal>
          <PublishConfirmModal
            id={r.id}
            mode="unpublish"
            resourceLabel={`The update "${r.title}"`}
          >
            <form
              action={async (fd) => {
                "use server";
                await unpublishUpdate(fd);
              }}
              className="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={r.id} />
              <Link
                href="?"
                replace
                scroll={false}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-amber-600 px-4 text-sm font-medium text-white hover:bg-amber-700"
              >
                Unpublish
              </button>
            </form>
          </PublishConfirmModal>
        </span>
      ))}
    </div>
  );
}

function UpdateForm({ row }: { row?: UpdateRow }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertUpdate} submitLabel={row ? "Save changes" : "Create update"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <Field name="title" label="Title" required defaultValue={row?.title ?? ""} />
        <Field
          name="slug"
          label="Slug"
          required
          defaultValue={row?.slug ?? ""}
          hint="Lowercase letters, numbers, dashes."
        />
        <TextArea
          name="body"
          label="Body (markdown)"
          required
          defaultValue={row?.body ?? ""}
          rows={8}
        />
        <div className="grid grid-cols-3 gap-3">
          <Select
            name="category"
            label="Category"
            options={[
              { value: "release", label: "Release" },
              { value: "announcement", label: "Announcement" },
              { value: "maintenance", label: "Maintenance" },
            ]}
            defaultValue={row?.category ?? "release"}
          />
          <Select
            name="severity"
            label="Severity"
            options={[
              { value: "info", label: "Info" },
              { value: "warning", label: "Warning" },
              { value: "critical", label: "Critical" },
            ]}
            defaultValue={row?.severity ?? "info"}
          />
          <Select
            name="audience"
            label="Audience"
            options={[
              { value: "all", label: "All" },
              { value: "customers", label: "Customers" },
              { value: "admins", label: "Admins" },
            ]}
            defaultValue={row?.audience ?? "all"}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            name="publish_date"
            type="date"
            label="Publish date"
            defaultValue={row?.publish_date ? row.publish_date.slice(0, 10) : ""}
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
        <Checkbox name="pinned" label="Pin to top" defaultChecked={row?.pinned} />
      </AdminForm>
      {row ? (
        <form action={async (fd) => { await deleteUpdate(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete update
          </button>
        </form>
      ) : null}
    </div>
  );
}
