import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Compass,
  Inbox,
  LineChart,
  MessageSquareText,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("home");
  return {
    title:
      page?.seo_title ??
      page?.title ??
      "WorkVanta — The Operating System for Service Businesses",
    description:
      page?.seo_description ??
      "Replace CRM, project management, SOPs, billing, and brand tools with one premium platform built for real estate, contractors, healthcare, and local business.",
  };
}

export default async function LandingPage() {
  const page = await getPublishedCmsPage("home");
  if (page) return <CmsPageRenderer page={page} />;
  return <BootstrapHome />;
}

function BootstrapHome() {
  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#060E1E]">
        {/* Background gradient orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[120px]" />
          <div className="absolute -right-32 top-1/3 h-[400px] w-[400px] rounded-full bg-violet-600/15 blur-[100px]" />
          <div className="absolute bottom-0 left-1/2 h-[300px] w-[600px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[80px]" />
        </div>

        <div className="container relative grid items-center gap-12 py-16 lg:grid-cols-[0.95fr_1.05fr] lg:py-24">
          {/* Left — copy */}
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-brand-cyan" />
              Purpose-built for service operators
              <span className="ml-1 rounded-full bg-brand-cyan/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-cyan">
                New
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl font-bold leading-[1.1] tracking-tight text-white md:text-[3.5rem]">
                One platform to{" "}
                <span className="bg-gradient-to-r from-[#38BDF8] via-[#818CF8] to-[#C084FC] bg-clip-text text-transparent">
                  run, grow, and brand
                </span>{" "}
                your service business.
              </h1>
              <p className="max-w-xl text-lg leading-8 text-slate-400">
                Capture leads, move the pipeline, execute SOPs, launch campaigns,
                and keep client work visible — without stitching together five
                separate apps.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-6 text-base font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:-translate-y-px hover:shadow-blue-500/40 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-400/50"
              >
                Start free — no credit card
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 text-base font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20"
              >
                Book a guided demo
              </Link>
            </div>

            {/* Social proof numbers */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PROOF_POINTS.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/8 bg-white/5 px-3 py-2.5 backdrop-blur-sm"
                >
                  <div className="text-xl font-bold text-white">{item.value}</div>
                  <div className="text-[11px] leading-4 text-slate-400">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — product screenshot */}
          <div className="relative">
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-blue-500/30 via-violet-500/20 to-cyan-500/20 blur-xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <div className="flex h-8 items-center gap-1.5 bg-[#0D1526] px-4">
                <span className="h-3 w-3 rounded-full bg-red-500/80" />
                <span className="h-3 w-3 rounded-full bg-amber-500/80" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                <span className="ml-3 text-[11px] text-slate-500">WorkVanta — Command Center</span>
              </div>
              <Image
                src="/assets/app/core/dashboards/workvanta-business-command-center-dashboard.webp"
                alt="WorkVanta command center dashboard showing pipeline, tasks, and operating insights"
                width={1280}
                height={860}
                priority
                className="aspect-[16/11] w-full object-cover"
              />
              {/* Floating stat card */}
              <div className="absolute bottom-6 left-4 rounded-xl border border-white/15 bg-[#0D1526]/90 px-4 py-3 backdrop-blur-md">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">Zero fake data</div>
                    <div className="text-[11px] text-slate-400">All metrics from your live DB</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST STRIP ──────────────────────────────────────────── */}
      <section className="border-y border-slate-200/80 bg-slate-50 py-5">
        <div className="container flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Built for
          </span>
          {["Real estate teams", "Field service contractors", "Local business operators", "Home care & healthcare"].map(
            (label) => (
              <div
                key={label}
                className="flex items-center gap-1.5 text-sm font-medium text-slate-600"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                {label}
              </div>
            )
          )}
        </div>
      </section>

      {/* ── PROBLEM → SOLUTION ───────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="container">
          <div className="mb-12 max-w-2xl">
            <div className="section-eyebrow">Why WorkVanta</div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-deep md:text-4xl">
              Stop juggling five apps to run one business.
            </h2>
            <p className="mt-4 text-lg leading-8 text-brand-muted">
              WorkVanta is the single layer where leads, delivery, brand, and
              team execution stay connected — so nothing falls through the gap
              between tools.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.title}
                  href={feature.href}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-blue/30 hover:shadow-elevated"
                >
                  <div
                    className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-bl-full opacity-[0.05] transition group-hover:opacity-[0.08]"
                    style={{ background: feature.gradient }}
                  />
                  <div
                    className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ background: feature.gradient }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-brand-deep">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-brand-muted">
                    {feature.body}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CONVERSION LOOP ──────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-slate-50 via-blue-50/40 to-violet-50/30 py-20">
        <div className="container grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
            <Image
              src="/assets/app/crm/close-more-deals-with-workvanta.webp"
              alt="WorkVanta CRM pipeline dashboard for closing more deals"
              width={1280}
              height={900}
              className="aspect-[16/11] w-full object-cover"
            />
          </div>
          <div>
            <div className="section-eyebrow">Revenue motion</div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-deep md:text-4xl">
              Make the next best revenue action obvious.
            </h2>
            <p className="mt-3 text-brand-muted">
              WorkVanta connects inbound leads, CRM records, deal stages,
              activity, tasks, and campaigns so your team sees what needs a
              response before the opportunity cools off.
            </p>
            <div className="mt-7 grid gap-3">
              {CONVERSION_LOOP.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex gap-4 rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 text-sm font-bold text-white shadow-sm">
                      {i + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-brand-blue" />
                        <h3 className="font-semibold text-brand-deep">{step.title}</h3>
                      </div>
                      <p className="mt-1 text-sm leading-6 text-brand-muted">{step.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── INDUSTRIES ───────────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="container">
          <div className="mb-10 max-w-2xl">
            <div className="section-eyebrow">Vertical workspaces</div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-deep md:text-4xl">
              Start with your industry. Expand into every workflow.
            </h2>
            <p className="mt-3 text-brand-muted">
              Each workspace surfaces the modules, fields, and automations your
              team actually needs — nothing generic, nothing locked behind a
              separate SKU.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {INDUSTRIES.map((industry) => {
              const Icon = industry.icon;
              return (
                <Link
                  key={industry.title}
                  href={industry.href}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-blue/30 hover:shadow-elevated"
                >
                  <div className="relative overflow-hidden">
                    <Image
                      src={industry.image}
                      alt={industry.alt}
                      width={980}
                      height={540}
                      loading="eager"
                      className="aspect-[16/8] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        <Icon className="h-3.5 w-3.5" />
                        {industry.tag}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-brand-deep">{industry.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-brand-muted">{industry.body}</p>
                    <ul className="mt-4 grid gap-2 text-sm text-brand-ink sm:grid-cols-2">
                      {industry.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                    <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
                      See the workspace
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#060E1E] py-24">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-48 top-0 h-[400px] w-[400px] rounded-full bg-blue-600/20 blur-[120px]" />
          <div className="absolute -right-48 bottom-0 h-[400px] w-[400px] rounded-full bg-violet-600/20 blur-[120px]" />
        </div>
        <div className="container relative text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" />
            Role-aware, RLS-backed workspaces
          </span>
          <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-white md:text-5xl">
            Give leads, projects, SOPs, and clients one{" "}
            <span className="bg-gradient-to-r from-[#38BDF8] to-[#818CF8] bg-clip-text text-transparent">
              shared source of truth.
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-400">
            Create your workspace, invite the team, and start with the modules
            that create revenue fastest. Free to start, no credit card needed.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-8 text-base font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:-translate-y-px hover:shadow-blue-500/50 hover:shadow-xl"
            >
              Create your workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-8 text-base font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-white/10"
            >
              Compare plans
            </Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-5 text-sm text-slate-500">
            {["Free to start", "No credit card required", "Cancel anytime", "Real data from day one"].map(
              (item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  {item}
                </span>
              )
            )}
          </div>
        </div>
      </section>
    </>
  );
}

const PROOF_POINTS = [
  { value: "5+", label: "Systems replaced" },
  { value: "38", label: "RLS-backed tables" },
  { value: "4", label: "Service verticals" },
  { value: "0", label: "Fake data policy" },
];

const FEATURES = [
  {
    href: "/features",
    icon: Compass,
    gradient: "linear-gradient(135deg, #2563EB, #7C3AED)",
    title: "Command center dashboard",
    body: "A daily operating view for pipeline, tasks, contacts, reports, and activity — all from live workspace data.",
  },
  {
    href: "/features",
    icon: Workflow,
    gradient: "linear-gradient(135deg, #7C3AED, #C084FC)",
    title: "SOPs and automations",
    body: "Convert playbooks into assigned workflows with status, owners, history, and automatic progression.",
  },
  {
    href: "/solutions",
    icon: Building2,
    gradient: "linear-gradient(135deg, #0EA5E9, #2563EB)",
    title: "Vertical-aware modules",
    body: "Real estate, field service, local business, and healthcare workflows in one shell — no extra seats.",
  },
  {
    href: "/features",
    icon: Palette,
    gradient: "linear-gradient(135deg, #F59E0B, #EF4444)",
    title: "Brand and creative studio",
    body: "Keep assets, guidelines, campaigns, and creative production connected to live operations.",
  },
  {
    href: "/features",
    icon: MessageSquareText,
    gradient: "linear-gradient(135deg, #10B981, #0EA5E9)",
    title: "Campaigns and messaging",
    body: "Lead, client, email, and SMS conversations stay close to the CRM — no context switching.",
  },
  {
    href: "/security",
    icon: ShieldCheck,
    gradient: "linear-gradient(135deg, #1E293B, #475569)",
    title: "Security and auditability",
    body: "Workspace isolation, RBAC roles, audit logs, and transparent setup states across every module.",
  },
];

const CONVERSION_LOOP = [
  {
    icon: Inbox,
    title: "Capture every lead",
    body: "Forms, campaign responses, referrals, and imports flow directly into the CRM with source tracking.",
  },
  {
    icon: BadgeCheck,
    title: "Qualify with context",
    body: "Scores, sources, notes, companies, and full activity history keep follow-up precise and personal.",
  },
  {
    icon: Zap,
    title: "Move work forward",
    body: "Quick Create, tasks, SOPs, automations, and messages keep the next action visible for every team member.",
  },
  {
    icon: LineChart,
    title: "Measure conversion",
    body: "Pipeline, reports, activity logs, and client health show exactly what is working and what needs attention.",
  },
];

const INDUSTRIES = [
  {
    href: "/solutions",
    icon: Building2,
    tag: "Real estate",
    title: "Real estate teams",
    body: "Coordinate listings, showings, leases, rent collection, maintenance, and client records in one workspace.",
    image: "/assets/app/real-estate/saas-real-estate-dashboard-interface.webp",
    alt: "WorkVanta real estate dashboard interface",
    bullets: ["Listings and showings", "Lease workflows", "Client document vault", "Maintenance requests"],
  },
  {
    href: "/solutions",
    icon: Users,
    tag: "Field service",
    title: "Contractors and field service",
    body: "Run estimates, projects, work orders, vendors, inventory, safety, and client updates without a second tool.",
    image: "/assets/app/contractors/field-service-scheduling-dashboard-ui.webp",
    alt: "WorkVanta field service scheduling dashboard",
    bullets: ["Estimates and proposals", "Work orders", "Vendor management", "Safety workflows"],
  },
];
