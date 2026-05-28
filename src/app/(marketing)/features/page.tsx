import type { Metadata } from "next";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";
import { CmsFallbackPage } from "@/components/cms/cms-fallback-page";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("features");
  return {
    title: page?.seo_title ?? page?.title ?? "Features",
    description:
      page?.seo_description ??
      "Every module you need to run a service business: CRM, tasks, SOPs, brand, automations, AI, billing.",
  };
}

export default async function FeaturesPage() {
  const page = await getPublishedCmsPage("features");
  if (!page) {
    return (
      <CmsFallbackPage
        title="Features"
        slug="features"
        description="The features overview is awaiting publication in the admin CMS."
      />
    );
  }
  return <CmsPageRenderer page={page} />;
}
