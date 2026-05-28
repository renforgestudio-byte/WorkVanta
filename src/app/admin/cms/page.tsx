import Link from "next/link";
import { FileText, Megaphone, Sparkles, HelpCircle, Building2, ScrollText } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";

export const metadata = { title: "CMS" };

interface Stat {
  total: number;
  draft: number;
  published: number;
}

async function statFor(supabase: Awaited<ReturnType<typeof createServerClient>>, table: string): Promise<Stat> {
  const [total, draft, published] = await Promise.all([
    supabase.from(table).select("id", { count: "exact", head: true }),
    supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "draft"),
    supabase.from(table).select("id", { count: "exact", head: true }).eq("status", "published"),
  ]);
  return {
    total: total.count ?? 0,
    draft: draft.count ?? 0,
    published: published.count ?? 0,
  };
}

const CARDS = [
  { href: "/admin/cms/pages", title: "Pages", icon: FileText, table: "cms_pages", desc: "Marketing, legal, and platform pages" },
  { href: "/admin/updates", title: "Updates", icon: Megaphone, table: "platform_updates", desc: "Release notes and announcements" },
  { href: "/admin/testimonials", title: "Testimonials", icon: Sparkles, table: "testimonials", desc: "Customer quotes" },
  { href: "/admin/faqs", title: "FAQs", icon: HelpCircle, table: "faqs", desc: "Frequently asked questions" },
  { href: "/admin/industries", title: "Industries", icon: Building2, table: "industry_solutions", desc: "Vertical solution pages" },
  { href: "/admin/legal", title: "Legal", icon: ScrollText, table: "cms_pages", desc: "Privacy, terms, security" },
] as const;

export default async function CmsOverviewPage() {
  const supabase = await createServerClient();
  const stats = await Promise.all(
    CARDS.map((c) => statFor(supabase, c.table))
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="CMS overview"
        description="Every public-facing content type is editable here. Drafts stay invisible until you publish."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card, idx) => {
          const Icon = card.icon;
          const s = stats[idx];
          return (
            <Link
              key={card.href}
              href={card.href}
              className="card p-5 transition-colors hover:border-brand-blue/40"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
                <Icon className="h-5 w-5" />
              </div>
              <div className="text-base font-semibold text-brand-deep">
                {card.title}
              </div>
              <div className="mt-0.5 text-sm text-brand-muted">{card.desc}</div>
              <div className="mt-3 flex items-center gap-3 text-xs text-brand-muted">
                <span>
                  <span className="font-medium text-brand-ink">{s.published}</span>{" "}
                  published
                </span>
                <span aria-hidden>·</span>
                <span>
                  <span className="font-medium text-brand-ink">{s.draft}</span>{" "}
                  draft
                </span>
                <span aria-hidden>·</span>
                <span>
                  <span className="font-medium text-brand-ink">{s.total}</span>{" "}
                  total
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
