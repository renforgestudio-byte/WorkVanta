import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("about");
  return {
    title: page?.seo_title ?? page?.title ?? "About",
    description:
      page?.seo_description ??
      "How WorkVanta replaces fragmented tools with one premium command center for service businesses.",
  };
}

export default async function AboutPage() {
  const page = await getPublishedCmsPage("about");
  if (page) return <CmsPageRenderer page={page} />;

  // Bootstrap default until cms_pages.about is published.
  return (
    <div className="container max-w-3xl py-20">
      <h1 className="text-4xl font-semibold text-brand-deep">About WorkVanta</h1>
      <p className="mt-4 text-lg text-brand-muted">
        WorkVanta is a multi-tenant business command center built for service
        businesses. We unify SOPs, CRM, brand operations, and job-specific
        workflows so teams can run their business like a system — not a stack
        of disconnected tools.
      </p>
      <p className="mt-4 text-brand-ink">
        We&apos;re building first for real estate agents and contractors. Local
        businesses, clinics, and home care providers are next.
      </p>
      <p className="mt-8 text-xs text-brand-muted">
        Edit this page from{" "}
        <Link href="/admin/cms/pages" className="underline">
          /admin/cms/pages
        </Link>{" "}
        — once published, the CMS version replaces this fallback.
      </p>
    </div>
  );
}
