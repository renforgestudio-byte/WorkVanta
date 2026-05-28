import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Pin } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { CmsFallbackPage } from "@/components/cms/cms-fallback-page";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Updates",
  description: "Release notes, announcements, and maintenance notices from WorkVanta.",
};

interface UpdateRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  category: string;
  severity: string;
  publish_date: string | null;
  pinned: boolean;
}

export default async function UpdatesIndexPage() {
  if (!supabaseConfigured()) {
    return (
      <CmsFallbackPage title="Updates" slug="updates" description="Database not configured." />
    );
  }
  const supabase = await createServerClient();
  // /updates surfaces everything published EXCEPT category='blog' (blog has
  // its own index at /blog). Pinned items float to the top.
  const { data } = await supabase
    .from("platform_updates")
    .select("id, slug, title, body, category, severity, publish_date, pinned")
    .eq("status", "published")
    .neq("category", "blog")
    .order("pinned", { ascending: false })
    .order("publish_date", { ascending: false, nullsFirst: false });
  const rows = (data ?? []) as UpdateRow[];

  return (
    <div className="container max-w-3xl py-20">
      <div className="text-xs font-semibold uppercase tracking-widest text-brand-blue">
        Changelog
      </div>
      <h1 className="mt-2 text-4xl font-semibold text-brand-deep md:text-5xl">
        Updates &amp; release notes
      </h1>
      <p className="mt-3 max-w-xl text-brand-muted">
        Everything we ship, week by week. Subscribe in your account settings
        to be notified by email.
      </p>

      {rows.length === 0 ? (
        <div className="mt-16 rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-brand-deep">No updates yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
            Publish your first release note from /admin/updates.
          </p>
        </div>
      ) : (
        <ol className="mt-10 space-y-6">
          {rows.map((u) => (
            <li
              key={u.id}
              className="border-l-2 border-brand-border pl-5 transition-colors hover:border-brand-violet"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    u.category === "release"
                      ? "blue"
                      : u.category === "maintenance"
                        ? "amber"
                        : "violet"
                  }
                >
                  {u.category}
                </Badge>
                {u.pinned ? (
                  <Badge tone="amber">
                    <span className="inline-flex items-center gap-1">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  </Badge>
                ) : null}
                {u.publish_date ? (
                  <time className="inline-flex items-center gap-1 text-xs text-brand-muted">
                    <CalendarDays className="h-3 w-3" />
                    {new Date(u.publish_date).toLocaleDateString()}
                  </time>
                ) : null}
              </div>
              <h2 className="mt-1 text-lg font-semibold text-brand-deep">
                <Link href={`/blog/${u.slug}`} className="hover:text-brand-blue">
                  {u.title}
                </Link>
              </h2>
              <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-brand-ink">
                {u.body}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
