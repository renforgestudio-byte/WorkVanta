import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";
import { CmsFallbackPage } from "@/components/cms/cms-fallback-page";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("solutions");
  return {
    title: page?.seo_title ?? page?.title ?? "Solutions",
    description:
      page?.seo_description ??
      "Vertical solutions for real estate, contractors, local business, healthcare, and home care.",
  };
}

interface IndustryRow {
  industry_key: string;
  title: string;
  tagline: string | null;
}

export default async function SolutionsPage() {
  const page = await getPublishedCmsPage("solutions");

  // If the admin published a /solutions CMS page, render it directly.
  // Otherwise auto-render a default solutions hub from industry_solutions.
  if (page) return <CmsPageRenderer page={page} />;

  if (!supabaseConfigured()) {
    return (
      <CmsFallbackPage
        title="Solutions"
        slug="solutions"
        description="Database not configured."
      />
    );
  }

  const supabase = await createServerClient();
  const { data } = await supabase
    .from("industry_solutions")
    .select("industry_key, title, tagline, sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  const industries = (data ?? []) as IndustryRow[];

  if (industries.length === 0) {
    return (
      <CmsFallbackPage
        title="Solutions"
        slug="solutions"
        description="No industry solutions have been published yet. Publish one from /admin/industries."
      />
    );
  }

  return (
    <div className="container max-w-6xl py-20">
      <div className="mx-auto max-w-2xl text-center">
        <div className="text-xs font-semibold uppercase tracking-widest text-brand-violet">
          Solutions
        </div>
        <h1 className="mt-2 text-4xl font-semibold text-brand-deep md:text-5xl">
          Built for your industry
        </h1>
        <p className="mt-3 text-brand-muted">
          One platform, vertical-aware modules — pick your industry to see the
          exact workflows we ship.
        </p>
      </div>
      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {industries.map((i) => (
          <Link
            key={i.industry_key}
            href={`/solutions/${i.industry_key.replace(/_/g, "-")}`}
            className="card p-6 transition-colors hover:border-brand-blue/40"
          >
            <h3 className="text-lg font-semibold text-brand-deep">{i.title}</h3>
            {i.tagline ? (
              <p className="mt-1 text-sm text-brand-muted">{i.tagline}</p>
            ) : null}
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-blue">
              See the playbook
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
