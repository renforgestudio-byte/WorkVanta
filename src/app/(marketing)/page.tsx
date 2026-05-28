import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Inbox,
  LineChart,
  Megaphone,
  Palette,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("home");
  return {
    title: page?.seo_title ?? page?.title ?? "WorkVanta — Business Command Center",
    description:
      page?.seo_description ??
      "Replace CRM, project management, SOPs, billing, and brand tools with one premium platform built for real estate, contractors, healthcare, home care, and local business.",
  };
}

/**
 * Landing page. Renders the published CMS `home` page when available;
 * otherwise falls back to the bootstrap default below. The default is here
 * so the marketing site stays usable while the CMS row sits in draft —
 * once an admin publishes `cms_pages.home`, this fallback is no longer used.
 *
 * Migration 0012 seeds a draft `home` row with a hero block ready to publish.
 */
export default async function LandingPage() {
  const page = await getPublishedCmsPage("home");
  if (page) return <CmsPageRenderer page={page} />;
  return <BootstrapHome />;
}

function BootstrapHome() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-violet-50 via-white to-white" />
        <div className="container grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-800">
              <Sparkles className="h-3.5 w-3.5" />
              Built for real estate and contractors first
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-brand-deep md:text-6xl">
              Run your business.{" "}
              <span className="bg-gradient-to-r from-brand-violet to-brand-blue bg-clip-text text-transparent">
                Grow with clarity.
              </span>
            </h1>
            <p className="max-w-xl text-lg text-brand-muted">
              WorkVanta is the all-in-one business command center that unifies
              your CRM, pipeline, tasks, SOPs, brand, and creative — so you can
              focus on what matters most.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn-primary h-11 px-5 text-base">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/pricing" className="btn-secondary h-11 px-5 text-base">
                See pricing
              </Link>
            </div>
            <ul className="grid gap-3 pt-3 text-sm text-brand-ink sm:grid-cols-3">
              {[
                "Complete visibility",
                "Smarter workflows",
                "Stronger relationships",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-violet-200 via-blue-100 to-cyan-100 opacity-70 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/public/home/landing-hero-run-business-grow-with-clarity.webp"
              alt="WorkVanta dashboard preview"
              className="w-full rounded-2xl border border-brand-border shadow-elevated"
            />
          </div>
        </div>
      </section>

      <section className="border-t border-brand-border bg-white py-20">
        <div className="container">
          <div className="mb-12 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-brand-blue">
              Platform
            </div>
            <h2 className="mt-2 text-3xl font-semibold text-brand-deep md:text-4xl">
              One workspace. Every workflow.
            </h2>
            <p className="mt-3 text-brand-muted">
              Stop juggling tools. WorkVanta connects every part of your
              business in a single, structured operating workspace.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-brand-deep">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-sm text-brand-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="container">
          <div className="mb-10 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-brand-blue">
              Industries
            </div>
            <h2 className="mt-2 text-3xl font-semibold text-brand-deep md:text-4xl">
              Tailored for service businesses
            </h2>
            <p className="mt-3 text-brand-muted">
              MVP-first for real estate and contractors, with healthcare,
              clinics, and home care providers coming next. See{" "}
              <Link href="/solutions" className="text-brand-blue underline">
                all solutions
              </Link>
              .
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {INDUSTRIES.map((i) => (
              <div key={i.title} className="card p-7">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-brand-violet">
                  <i.icon className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-semibold text-brand-deep">
                  {i.title}
                </h3>
                <p className="mt-2 text-sm text-brand-muted">{i.body}</p>
                <ul className="mt-4 space-y-2 text-sm text-brand-ink">
                  {i.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-navy py-20 text-white">
        <div className="container grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold md:text-4xl">
              Start running your business like a system.
            </h2>
            <p className="mt-3 max-w-lg text-slate-300">
              Spin up your workspace in minutes. Invite your team. Bring your
              SOPs, brand, and customer data into one connected command center.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <Link href="/signup" className="btn-primary h-11 px-6 text-base">
              Create your workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="btn-secondary h-11 border-white/20 bg-white/5 px-6 text-base text-white hover:bg-white/10"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

const FEATURES = [
  {
    icon: Compass,
    title: "Unified command center",
    body: "Dashboard, CRM, pipeline, calendar, and reports — every signal in one place.",
  },
  {
    icon: Workflow,
    title: "SOPs that run themselves",
    body: "Turn your playbooks into structured workflows you can assign and track.",
  },
  {
    icon: Building2,
    title: "Job-specific modules",
    body: "Industry-aware fields and templates for real estate, contractors, and beyond.",
  },
  {
    icon: Palette,
    title: "Brand intelligence",
    body: "Your brand profile and assets live alongside Creative Studio for on-brand output.",
  },
  {
    icon: Megaphone,
    title: "Campaigns + automations",
    body: "Email, SMS, and lead-ad capture wired to your CRM. Real connectors, not toys.",
  },
  {
    icon: ShieldCheck,
    title: "Workspace-level security",
    body: "Row-level isolation, role-based access, and audit logs across every module.",
  },
];

const INDUSTRIES = [
  {
    icon: Inbox,
    title: "Real estate",
    body: "From inbound lead capture to closing checklists — everything a broker or team needs.",
    bullets: [
      "Inbound lead capture + qualification",
      "Showing and tour coordination",
      "Property flyer + brand-aware templates",
      "Closing SOPs + client document vault",
    ],
  },
  {
    icon: LineChart,
    title: "Contractors",
    body: "Win bids, run projects, and keep clients in the loop — without the spreadsheet sprawl.",
    bullets: [
      "Field intake + photo capture",
      "Estimates, proposals, and change orders",
      "Multi-phase project tracking",
      "Before/after creative templates",
    ],
  },
];
