import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink, Eye } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, Select, TextArea } from "@/components/ui/form-field";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { CmsBlockEditor } from "@/components/admin/cms-block-editor";
import { PublishConfirmModal } from "@/components/shared/publish-confirm-modal";
import {
  upsertCmsPage,
  publishCmsPage,
  unpublishCmsPage,
  deleteCmsPage,
} from "@/app/actions/admin/cms-pages";

export const metadata = { title: "Edit CMS Page" };

interface PageRow {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  category: string;
  status: "draft" | "published" | "archived";
  sections_json: unknown;
  published_at: string | null;
  updated_at: string;
}

const CATEGORY_OPTIONS = [
  { value: "marketing", label: "Marketing" },
  { value: "legal", label: "Legal" },
  { value: "solutions", label: "Solutions" },
  { value: "system", label: "System" },
];

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export default async function EditCmsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isNew = id === "new";

  const supabase = await createServerClient();
  let row: PageRow | null = null;
  if (!isNew) {
    const { data } = await supabase
      .from("cms_pages")
      .select(
        "id, slug, title, seo_title, seo_description, og_image_url, category, status, sections_json, published_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();
    row = data as PageRow | null;
    if (!row) notFound();
  }

  async function handleSubmit(formData: FormData) {
    "use server";
    if (row) formData.set("id", row.id);
    const result = await upsertCmsPage(formData);
    if (result.ok && result.id && isNew) {
      redirect(`/admin/cms/pages/${result.id}`);
    }
    if (result.ok && row) {
      redirect(`/admin/cms/pages/${row.id}`);
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "CMS", href: "/admin/cms" },
          { label: "Pages", href: "/admin/cms/pages" },
          { label: row?.title ?? "New page" },
        ]}
      />

      <AdminPageHeader
        title={isNew ? "New CMS page" : (row?.title ?? "Edit page")}
        description={
          isNew
            ? "Create a new marketing, solutions, or legal page."
            : `Slug: /${row?.slug}`
        }
        actions={
          row ? (
            <>
              <Badge
                tone={
                  row.status === "published"
                    ? "green"
                    : row.status === "archived"
                      ? "amber"
                      : "slate"
                }
              >
                {row.status}
              </Badge>
              <Link
                href={`/admin/cms/pages/${row.id}/preview`}
                className="btn-secondary h-9 px-3 text-sm"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </Link>
              {row.status === "published" ? (
                <Link
                  href={`/${row.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary h-9 px-3 text-sm"
                >
                  View live
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : null}
            </>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <AdminForm action={handleSubmit} submitLabel="Save page">
            <Field
              name="title"
              label="Title"
              required
              defaultValue={row?.title ?? ""}
              hint="Shown as the page heading and in browser tabs."
            />
            <Field
              name="slug"
              label="Slug (URL path)"
              required
              defaultValue={row?.slug ?? ""}
              hint="Lowercase, dashes, slashes only. Example: solutions/real-estate"
            />
            <Select
              name="category"
              label="Category"
              options={CATEGORY_OPTIONS}
              defaultValue={row?.category ?? "marketing"}
            />
            <Field
              name="seo_title"
              label="SEO title"
              defaultValue={row?.seo_title ?? ""}
              hint="Used in <title> tag. Falls back to page title."
            />
            <TextArea
              name="seo_description"
              label="SEO description"
              defaultValue={row?.seo_description ?? ""}
              hint="Meta description (max 320 chars)."
            />
            <Field
              name="og_image_url"
              label="Open Graph image URL"
              type="url"
              defaultValue={row?.og_image_url ?? ""}
              hint="Optional. Used by social previews."
            />
            <Select
              name="status"
              label="Status"
              options={STATUS_OPTIONS}
              defaultValue={row?.status ?? "draft"}
            />
            <div>
              <div className="mb-2 text-xs font-medium text-brand-ink">
                Content blocks
              </div>
              <CmsBlockEditor initial={row?.sections_json ?? []} />
            </div>
          </AdminForm>
        </div>

        <div className="space-y-4">
          {row ? (
            <>
              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-brand-deep">
                  Publishing
                </h3>
                {row.status !== "published" ? (
                  <Link
                    href={`?publish=${row.id}`}
                    className="btn-primary w-full h-9 text-sm justify-center"
                    replace
                    scroll={false}
                  >
                    Publish page
                  </Link>
                ) : (
                  <Link
                    href={`?unpublish=${row.id}`}
                    className="btn-secondary w-full h-9 text-sm justify-center"
                    replace
                    scroll={false}
                  >
                    Move to draft
                  </Link>
                )}
                <div className="mt-3 text-xs text-brand-muted">
                  {row.published_at
                    ? `Published ${new Date(row.published_at).toLocaleString()}`
                    : "Never published"}
                </div>
              </div>

              <PublishConfirmModal
                id={row.id}
                mode="publish"
                resourceLabel={`The page "${row.title}"`}
              >
                <form
                  action={async (fd) => {
                    "use server";
                    await publishCmsPage(fd);
                  }}
                  className="flex justify-end gap-2"
                >
                  <input type="hidden" name="id" value={row.id} />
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
                id={row.id}
                mode="unpublish"
                resourceLabel={`The page "${row.title}"`}
              >
                <form
                  action={async (fd) => {
                    "use server";
                    await unpublishCmsPage(fd);
                  }}
                  className="flex justify-end gap-2"
                >
                  <input type="hidden" name="id" value={row.id} />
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
                    Move to draft
                  </button>
                </form>
              </PublishConfirmModal>

              <div className="card p-5">
                <h3 className="mb-2 text-sm font-semibold text-red-900">
                  Danger zone
                </h3>
                <p className="mb-3 text-xs text-brand-muted">
                  Deleting a page is permanent. The public URL will 404
                  immediately after deletion.
                </p>
                <form action={async (fd) => { await deleteCmsPage(fd); }}>
                  <input type="hidden" name="id" value={row.id} />
                  <button
                    type="submit"
                    className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                  >
                    Delete page
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="card p-5">
              <h3 className="mb-2 text-sm font-semibold text-brand-deep">
                After save
              </h3>
              <p className="text-xs text-brand-muted">
                You&apos;ll be redirected to the edit screen where you can
                publish, view live, or delete this page.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
