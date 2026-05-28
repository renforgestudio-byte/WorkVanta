import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";
import type { CmsPageRow } from "@/lib/cms";

export const metadata = { title: "Preview CMS page" };

/**
 * Super-admin-only preview of a CMS page in its current (possibly draft)
 * state. Renders the same component the public site uses (CmsPageRenderer)
 * so what the admin sees here is exactly what the public will see when the
 * page is published.
 *
 * Guarded by the parent `/admin/layout.tsx` which calls `requireSuperAdmin()`.
 */
export default async function PreviewCmsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("cms_pages")
    .select(
      "id, slug, title, seo_title, seo_description, og_image_url, sections_json, category, status, published_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();
  const row = data as CmsPageRow | null;
  if (!row) notFound();

  return (
    <div className="-m-6 lg:-m-8">
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-amber-900 lg:px-6">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/cms/pages/${row.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to editor
          </Link>
          <span className="text-xs">
            <span className="font-semibold">Preview</span> — rendering current
            saved state (status: {row.status})
          </span>
        </div>
        <span className="text-xs">
          Slug: <code className="rounded bg-amber-100 px-1.5 py-0.5">/{row.slug}</code>
        </span>
      </div>
      <CmsPageRenderer page={row} />
    </div>
  );
}
