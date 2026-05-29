import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Hammer, HeartPulse, Store } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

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

  if (!supabaseConfigured()) return <StaticSolutionsPage />;

  const supabase = await createServerClient();
  const { data } = await supabase
    .from("industry_solutions")
    .select("industry_key, title, tagline, sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  const industries = (data ?? []) as IndustryRow[];

  if (industries.length === 0) return <StaticSolutionsPage />;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/60 bg-gradient-to-br from-[#F0F4FF] via-white to-[#F5F0FF] py-16 md:py-20">
        <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-violet-400/10 blur-[100px]" />
        <div className="container relative grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <div className="section-eyebrow">Solutions</div>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-brand-deep md:text-5xl">
              Built for{" "}
              <span className="text-gradient-blue">your industry</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-brand-muted">
              One platform, vertical-aware modules. Pick your industry to see
              the exact workflows, fields, and automations we ship.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary h-11 px-5">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary h-11 px-5">
                Book demo
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
            <Image
              src="/assets/pages/solutions/workvanta-saas-marketing-page-design.webp"
              alt="WorkVanta solutions dashboard preview"
              width={1280}
              height={760}
              priority
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Industry grid */}
      <div className="container max-w-6xl py-16">
        <div className="mb-8 max-w-2xl">
          <div className="section-eyebrow">Published playbooks</div>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-deep">
            Choose the workspace closest to how your team sells and delivers.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {industries.map((i) => (
            <Link
              key={i.industry_key}
              href={`/solutions/${i.industry_key.replace(/_/g, "-")}`}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-blue/30 hover:shadow-elevated"
            >
              <h3 className="text-base font-semibold text-brand-deep">{i.title}</h3>
              {i.tagline ? (
                <p className="mt-1 text-sm text-brand-muted">{i.tagline}</p>
              ) : null}
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
                See the playbook
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function StaticSolutionsPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-200/60 bg-gradient-to-br from-[#F0F4FF] via-white to-[#F5F0FF] py-16 md:py-20">
        <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-violet-400/10 blur-[100px]" />
        <div className="container relative max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <div className="section-eyebrow">Solutions</div>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-brand-deep md:text-5xl">
              Vertical workflows without{" "}
              <span className="text-gradient-blue">vertical software sprawl.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-brand-muted">
              Choose the business model closest to your team, then run CRM,
              operations, messaging, finance, and brand from one shell.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="btn-primary h-11 px-6">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary h-11 px-6">
                Book demo
              </Link>
            </div>
          </div>
        </div>
      </section>
      <div className="container max-w-6xl py-16">
        <div className="grid gap-5 md:grid-cols-2">
          {STATIC_SOLUTIONS.map((solution) => {
            const Icon = solution.icon;
            return (
              <Link
                key={solution.title}
                href={solution.href}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-blue/30 hover:shadow-elevated"
              >
                <div className="relative overflow-hidden">
                  <Image
                    src={solution.image}
                    alt={solution.alt}
                    width={980}
                    height={540}
                    loading="eager"
                    className="aspect-[16/8] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                </div>
                <div className="p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 text-white shadow-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-xl font-bold text-brand-deep">{solution.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-brand-muted">{solution.body}</p>
                  <ul className="mt-4 grid gap-2 text-sm text-brand-ink sm:grid-cols-2">
                    {solution.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
                    Start this workspace
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const STATIC_SOLUTIONS = [
  {
    href: "/signup",
    icon: Building2,
    title: "Real estate",
    body: "Manage listings, clients, showings, leases, rent, maintenance, and transaction work.",
    image: "/assets/app/real-estate/modern-property-management-dashboard-interface.webp",
    alt: "Real estate property management dashboard",
    points: ["Listings", "Showings", "Leases", "Rent collection"],
  },
  {
    href: "/signup",
    icon: Hammer,
    title: "Contractors",
    body: "Run estimates, work orders, vendors, inventory, field jobs, safety, and proposals.",
    image: "/assets/app/contractors/maintenance-management-dashboard-design.webp",
    alt: "Contractor maintenance management dashboard",
    points: ["Estimates", "Projects", "Work orders", "Vendors"],
  },
  {
    href: "/signup",
    icon: Store,
    title: "Local business",
    body: "Centralize bookings, reviews, service requests, messaging, surveys, and feedback.",
    image: "/assets/app/core/dashboards/business-dashboard-for-review-management.webp",
    alt: "Local business review management dashboard",
    points: ["Bookings", "Reviews", "Requests", "Messaging"],
  },
  {
    href: "/signup",
    icon: HeartPulse,
    title: "Healthcare",
    body: "Coordinate patients, appointments, encounters, care plans, providers, and billing.",
    image: "/assets/app/healthcare/healthcare-dashboard-for-patient-management.webp",
    alt: "Healthcare patient management dashboard",
    points: ["Patients", "Appointments", "Care plans", "Providers"],
  },
];
