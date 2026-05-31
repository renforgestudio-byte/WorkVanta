import Link from "next/link";
import { ArrowRight, FileText, Sparkles } from "lucide-react";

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
    <div className="bg-[linear-gradient(180deg,#F8FAFC_0%,#FFFFFF_54%,#F8FAFC_100%)]">
      <div className="container grid min-h-[520px] max-w-6xl items-center gap-10 py-20 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-brand-surface px-3 py-1 text-xs font-semibold text-brand-blue shadow-sm">
            <FileText className="h-3.5 w-3.5" />
            {slug} page
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-brand-deep md:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-brand-muted">
            {description ??
              `This page is being prepared. In the meantime, explore the product, pricing, and solutions that make up WorkVanta.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/" className="btn-primary h-11 px-5">
              Back to home
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn-secondary h-11 px-5">
              Contact sales
            </Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            "Unified CRM, pipeline, and client records",
            "SOPs, tasks, automations, and approvals",
            "Vertical modules for service businesses",
            "Billing, AI, reporting, and security surfaces",
          ].map((item) => (
            <div key={item} className="rounded-lg border border-brand-border bg-brand-surface p-4 shadow-sm">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-brand-violet">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-sm font-medium leading-6 text-brand-deep">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
