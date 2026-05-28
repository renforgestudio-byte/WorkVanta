import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";

export const metadata = { title: "Legal pages" };

interface Row {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  updated_at: string;
}

export default async function AdminLegalPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("cms_pages")
    .select("id, slug, title, status, published_at, updated_at")
    .eq("category", "legal")
    .order("title");

  const rows = (data ?? []) as Row[];

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Page",
      cell: (r) => (
        <Link
          href={`/admin/cms/pages/${r.id}`}
          className="font-medium text-brand-ink hover:text-brand-blue"
        >
          {r.title}
        </Link>
      ),
    },
    {
      key: "slug",
      header: "Slug",
      cell: (r) => <span className="text-xs text-brand-muted">/{r.slug}</span>,
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
    {
      key: "updated",
      header: "Last updated",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {new Date(r.updated_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Legal pages"
        description="Privacy, terms, and security pages. Same editor as marketing pages — only the category differs."
        createHref="/admin/cms/pages/new"
        createLabel="New legal page"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No legal pages yet"
          description="Seed via migration 0012 includes privacy, terms, security."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
