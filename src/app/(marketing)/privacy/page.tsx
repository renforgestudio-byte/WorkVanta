import type { Metadata } from "next";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("privacy");
  return {
    title: page?.seo_title ?? page?.title ?? "Privacy Policy",
    description: page?.seo_description ?? undefined,
  };
}

export default async function PrivacyPage() {
  const page = await getPublishedCmsPage("privacy");
  if (!page) {
    return (
      <div className="container max-w-3xl py-20 prose prose-slate">
        <h1>Privacy Policy</h1>
        <p className="text-brand-muted">
          This page has not been published yet. The CMS entry is awaiting legal
          review.
        </p>
      </div>
    );
  }
  return <CmsPageRenderer page={page} />;
}
