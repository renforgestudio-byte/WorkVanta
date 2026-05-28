import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { CmsFallbackPage } from "@/components/cms/cms-fallback-page";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description: "How service businesses run with WorkVanta — stories, guides, and patterns.",
};

interface PostRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  category: string;
  publish_date: string | null;
}

export default async function BlogIndexPage() {
  if (!supabaseConfigured()) {
    return (
      <CmsFallbackPage title="Blog" slug="blog" description="Database not configured." />
    );
  }
  const supabase = await createServerClient();
  // We read from platform_updates filtered to `category = 'blog'`.
  // Release notes live at /updates and use other categories.
  const { data } = await supabase
    .from("platform_updates")
    .select("id, slug, title, body, category, publish_date")
    .eq("status", "published")
    .eq("category", "blog")
    .order("publish_date", { ascending: false, nullsFirst: false });
  const posts = (data ?? []) as PostRow[];

  return (
    <div className="container max-w-5xl py-20">
      <div className="mx-auto max-w-2xl text-center">
        <div className="text-xs font-semibold uppercase tracking-widest text-brand-blue">
          Blog
        </div>
        <h1 className="mt-2 text-4xl font-semibold text-brand-deep md:text-5xl">
          Notes from the workshop
        </h1>
        <p className="mt-3 text-brand-muted">
          Field-tested patterns for running a service business in one command
          center.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="mt-16 rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-brand-deep">No posts yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
            The first articles are being written. In the meantime, check{" "}
            <Link href="/updates" className="text-brand-blue underline">
              /updates
            </Link>{" "}
            for release notes.
          </p>
        </div>
      ) : (
        <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {posts.map((p) => {
            const excerpt =
              p.body.length > 220 ? p.body.slice(0, 220) + "…" : p.body;
            return (
              <li key={p.id}>
                <Link
                  href={`/blog/${p.slug}`}
                  className="card block p-6 transition-colors hover:border-brand-blue/40"
                >
                  {p.publish_date ? (
                    <time className="inline-flex items-center gap-1 text-xs text-brand-muted">
                      <CalendarDays className="h-3 w-3" />
                      {new Date(p.publish_date).toLocaleDateString()}
                    </time>
                  ) : null}
                  <h2 className="mt-2 text-xl font-semibold text-brand-deep">
                    {p.title}
                  </h2>
                  <p className="mt-2 text-sm text-brand-muted">{excerpt}</p>
                  <span className="mt-4 inline-block text-sm font-medium text-brand-blue">
                    Read post →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
