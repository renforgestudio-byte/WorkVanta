import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { RowActions } from "@/components/ui/row-actions";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "CMS Pages" };

interface PageRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  updated_at: string;
}

export default async function CmsPagesListPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("cms_pages")
    .select("id, slug, title, category, status, published_at, updated_at")
    .order("category")
    .order("title");

  const rows = (data ?? []) as PageRow[];

  const columns: Column<PageRow>[] = [
    {
      key: "title",
      header: "Title",
      cell: (r) => (
        <Link href={`/admin/cms/pages/${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.title}
        </Link>
      ),
    },
    {
      key: "slug",
      header: "Slug",
      cell: (r) => <span className="text-xs text-brand-muted">/{r.slug}</span>,
    },
    {
      key: "category",
      header: "Category",
      cell: (r) => <Badge tone="slate">{r.category}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <CmsStatusBadge status={r.status} />,
    },
    {
      key: "updated",
      header: "Last updated",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {new Date(r.updated_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <RowActions
          actions={[
            { label: "Edit", href: `/admin/cms/pages/${r.id}` },
            {
              label: "View live",
              href: `/${r.slug}`,
              disabled: r.status !== "published",
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="CMS pages"
        description="Marketing, solutions, and legal pages. Drafts are hidden from the public site."
        createHref="/admin/cms/pages/new"
        createLabel="New page"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          Failed to load pages: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No CMS pages yet"
          description="Create your first page — homepage, features, about, etc."
          action={
            <Link href="/admin/cms/pages/new" className="btn-primary h-9 px-3 text-sm">
              New page
            </Link>
          }
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
