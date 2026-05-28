import "server-only";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

export interface CmsPageRow {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  sections_json: unknown;
  category: string;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  updated_at: string;
}

/** Read a published CMS page by slug. Returns null when not found / not configured. */
export async function getPublishedCmsPage(
  slug: string
): Promise<CmsPageRow | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("cms_pages")
    .select(
      "id, slug, title, seo_title, seo_description, og_image_url, sections_json, category, status, published_at, updated_at"
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return (data as CmsPageRow | null) ?? null;
}
