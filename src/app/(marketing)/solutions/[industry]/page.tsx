import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

export const revalidate = 60;

interface IndustryRow {
  industry_key: string;
  title: string;
  tagline: string | null;
  hero_image_url: string | null;
  modules_json: string[] | null;
  benefits_json: string[] | null;
  compliance_notes: string | null;
}

function keyFromSlug(slug: string): string {
  return slug.replace(/-/g, "_").toLowerCase();
}

async function fetchIndustry(slug: string): Promise<IndustryRow | null> {
  if (!supabaseConfigured()) return null;
  const supabase = await createServerClient();
  const key = keyFromSlug(slug);
  const { data } = await supabase
    .from("industry_solutions")
    .select(
      "industry_key, title, tagline, hero_image_url, modules_json, benefits_json, compliance_notes"
    )
    .eq("industry_key", key)
    .eq("status", "published")
    .maybeSingle();
  return (data as IndustryRow | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ industry: string }>;
}): Promise<Metadata> {
  const { industry } = await params;
  const row = await fetchIndustry(industry);
  return {
    title: row?.title ?? "Industry solution",
    description: row?.tagline ?? "WorkVanta vertical solution",
  };
}

export default async function IndustrySolutionPage({
  params,
}: {
  params: Promise<{ industry: string }>;
}) {
  const { industry } = await params;
  const row = await fetchIndustry(industry);
  if (!row) notFound();

  return (
    <article>
      <section className="bg-gradient-to-b from-violet-50 to-white py-20">
        <div className="container max-w-5xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-violet">
            For {row.title.toLowerCase()}
          </div>
          <h1 className="mt-2 text-4xl font-semibold text-brand-deep md:text-5xl">
            {row.title}
          </h1>
          {row.tagline ? (
            <p className="mt-4 max-w-2xl text-lg text-brand-muted">{row.tagline}</p>
          ) : null}
          <div className="mt-6 flex items-center gap-3">
            <Link href="/signup" className="btn-primary h-11 px-5 text-sm">
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn-secondary h-11 px-5 text-sm">
              Book a walkthrough
            </Link>
          </div>
        </div>
      </section>

      {row.benefits_json && row.benefits_json.length > 0 ? (
        <section className="container max-w-5xl py-12">
          <h2 className="text-2xl font-semibold text-brand-deep">What you get</h2>
          <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {row.benefits_json.map((b) => (
              <li key={b} className="flex items-start gap-2 rounded-xl border border-brand-border bg-white p-4 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span className="text-brand-ink">{b}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {row.modules_json && row.modules_json.length > 0 ? (
        <section className="container max-w-5xl py-12">
          <h2 className="text-2xl font-semibold text-brand-deep">Modules included</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {row.modules_json.map((m) => (
              <span
                key={m}
                className="rounded-full border border-brand-border bg-slate-50 px-3 py-1 text-xs font-medium capitalize text-brand-ink"
              >
                {m.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {row.compliance_notes ? (
        <section className="container max-w-5xl py-12">
          <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">Compliance &amp; sourcing</div>
              <p className="mt-1">{row.compliance_notes}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-brand-navy py-16 text-white">
        <div className="container max-w-4xl text-center">
          <h2 className="text-3xl font-semibold">
            Run {row.title.toLowerCase()} like a system
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            Spin up a workspace and bring your team in. We&apos;ll preselect the
            modules your industry needs.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="btn-primary h-11 px-6 text-base">
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center rounded-lg border border-white/20 bg-white/5 px-6 text-base font-medium text-white hover:bg-white/10"
            >
              See pricing
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
