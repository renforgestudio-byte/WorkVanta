import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

export const revalidate = 60;

interface PostRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  category: string;
  publish_date: string | null;
}

async function fetchPost(slug: string): Promise<PostRow | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("platform_updates")
    .select("id, slug, title, body, category, publish_date")
    .eq("slug", slug)
    .eq("status", "published")
    .eq("category", "blog")
    .maybeSingle();
  return (data as PostRow | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPost(slug);
  return {
    title: post?.title ?? "Post",
    description: post?.body?.slice(0, 200) ?? "WorkVanta blog post",
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchPost(slug);
  if (!post) notFound();

  return (
    <article className="container max-w-3xl py-16">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to blog
      </Link>
      {post.publish_date ? (
        <time className="mt-6 inline-flex items-center gap-1 text-xs text-brand-muted">
          <CalendarDays className="h-3 w-3" />
          {new Date(post.publish_date).toLocaleDateString()}
        </time>
      ) : null}
      <h1 className="mt-2 text-4xl font-semibold text-brand-deep md:text-5xl">
        {post.title}
      </h1>
      <div className="prose prose-slate mt-8 max-w-none">
        {/* Body is plain-text/markdown-ish. Rich markdown rendering lands in a
            later phase once we adopt a sanitized markdown lib. For now we keep
            paragraph breaks and avoid injecting arbitrary HTML. */}
        <div className="whitespace-pre-line text-base leading-relaxed text-brand-ink">
          {post.body}
        </div>
      </div>
    </article>
  );
}
