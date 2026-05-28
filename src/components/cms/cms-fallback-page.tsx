import Link from "next/link";
import { FileText } from "lucide-react";

/**
 * Friendly fallback shown when a marketing route's CMS page hasn't been
 * published yet. Honest "draft pending" instead of a hardcoded marketing
 * page that drifts from the CMS source of truth.
 *
 * The CTA links super-admins to /admin to publish; for the rest of the
 * world it just reads as "this section is coming".
 */
export function CmsFallbackPage({
  title,
  slug,
  description,
}: {
  title: string;
  slug: string;
  description?: string;
}) {
  return (
    <div className="container max-w-3xl py-24 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-brand-muted">
        <FileText className="h-5 w-5" />
      </div>
      <h1 className="text-3xl font-semibold text-brand-deep">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-brand-muted">
        {description ??
          `This page is being prepared. Check back soon, or visit the admin to publish content for the ${slug} page.`}
      </p>
      <div className="mt-6 flex items-center justify-center gap-3 text-sm">
        <Link href="/" className="btn-secondary h-9 px-3">
          Back to home
        </Link>
        <Link
          href={`/admin/cms/pages?slug=${slug}`}
          className="text-brand-blue hover:underline"
        >
          Open in admin
        </Link>
      </div>
    </div>
  );
}
