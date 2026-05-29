import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("features");
  return {
    title: page?.seo_title ?? page?.title ?? "Features",
    description:
      page?.seo_description ??
      "Every module you need to run a service business: CRM, tasks, SOPs, brand, automations, AI, billing.",
  };
}

export default async function FeaturesPage() {
  const page = await getPublishedCmsPage("features");
  if (page) return <CmsPageRenderer page={page} />;
  return <DefaultFeaturesPage />;
}

function DefaultFeaturesPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/60 bg-gradient-to-br from-[#F0F4FF] via-white to-[#F5F0FF] py-16 lg:py-20">
        <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-blue-400/10 blur-[100px]" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[300px] rounded-full bg-violet-400/10 blur-[80px]" />
        <div className="container relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <div className="section-eyebrow">Features</div>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-brand-deep md:text-5xl">
              One operating layer for{" "}
              <span className="text-gradient-blue">
                sales, delivery, and brand.
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-brand-muted">
              WorkVanta gives service businesses a single interface for the
              workflows that turn demand into delivered work and repeat clients.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary h-11 px-5">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/solutions" className="btn-secondary h-11 px-5">
                See solutions
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
            <Image
              src="/assets/app/core/dashboards/modern-saas-dashboard-interface-overview.webp"
              alt="WorkVanta SaaS dashboard interface overview"
              width={1280}
              height={860}
              priority
              className="aspect-[16/11] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200/80 bg-white py-16">
        <div className="container">
          <div className="mb-10 max-w-2xl">
            <div className="section-eyebrow">Core modules</div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
              Built as one workspace, not a bundle of disconnected tabs.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <Link
                  href={module.href}
                  key={module.title}
                  className="card group block p-5 transition duration-200 hover:-translate-y-1 hover:border-brand-blue/40 hover:shadow-elevated"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-brand-blue">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-brand-deep">{module.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-brand-muted">{module.body}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
                    Start with this
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container py-16">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <div className="section-eyebrow">UX principles</div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
              Designed to reduce tool fatigue and missed follow-up.
            </h2>
            <p className="mt-3 text-brand-muted">
              Every module shares the same navigation, quick-create pattern,
              honest setup states, data tables, and focused empty states.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {UX_POINTS.map((point) => (
              <div key={point} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <p className="text-sm leading-6 text-brand-ink">{point}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#060E1E] py-16">
        <div className="pointer-events-none absolute -left-32 top-0 h-[300px] w-[300px] rounded-full bg-blue-600/20 blur-[80px]" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-[300px] w-[300px] rounded-full bg-violet-600/20 blur-[80px]" />
        <div className="container relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white">
              See how the pieces fit your service business.
            </h2>
            <p className="mt-2 max-w-2xl text-slate-400">
              Start from a vertical solution, then layer in the modules your
              team needs next. Free to start, no credit card required.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link
              href="/signup"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-6 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-px hover:shadow-xl"
            >
              Start free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 text-sm font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-white/10"
            >
              Book demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

const MODULES = [
  {
    href: "/signup",
    icon: LayoutDashboard,
    title: "Dashboard",
    body: "Daily command center for pipeline, tasks, activity, and live workspace health.",
  },
  {
    href: "/signup",
    icon: Users,
    title: "CRM and pipeline",
    body: "Leads, contacts, companies, clients, deals, referrals, and activity tracking.",
  },
  {
    href: "/signup",
    icon: BookOpenCheck,
    title: "SOPs and tasks",
    body: "Turn repeatable work into assigned steps, checklists, approvals, and timelines.",
  },
  {
    href: "/signup",
    icon: Workflow,
    title: "Automations",
    body: "Rules and run history for the operational handoffs that should not be manual.",
  },
  {
    href: "/signup",
    icon: Megaphone,
    title: "Campaigns",
    body: "Campaign management, messaging, inboxes, analytics, and client communication.",
  },
  {
    href: "/signup",
    icon: Palette,
    title: "Brand studio",
    body: "Assets, guidelines, creative projects, brand scanning, and marketing production.",
  },
  {
    href: "/signup",
    icon: CreditCard,
    title: "Billing and finance",
    body: "Plans, invoices, expenses, payments, owner statements, and usage surfaces.",
  },
  {
    href: "/security",
    icon: ShieldCheck,
    title: "Security",
    body: "Workspace isolation, roles, audit logs, platform banners, and setup transparency.",
  },
  {
    href: "/signup",
    icon: Inbox,
    title: "Messaging",
    body: "Team, client, lead, email, Meta, and WhatsApp inbox routes in one shell.",
  },
  {
    href: "/signup",
    icon: BarChart3,
    title: "Reports",
    body: "Operating reports, usage, performance analytics, and pipeline visibility.",
  },
  {
    href: "/signup",
    icon: Sparkles,
    title: "AI assistant",
    body: "Provider-aware AI surfaces with limits, usage, and honest connection states.",
  },
  {
    href: "/solutions",
    icon: CheckCircle2,
    title: "Vertical modules",
    body: "Real estate, field service, local business, and healthcare workspaces.",
  },
];

const UX_POINTS = [
  "Quick Create keeps high-frequency actions one click away.",
  "Tables use responsive overflow instead of breaking mobile layouts.",
  "Every icon-only and navigation action has keyboard-visible focus treatment.",
  "Empty states explain the next real action instead of displaying fake data.",
  "Setup banners tell teams what is not connected yet.",
  "Dashboard views prioritize scan speed, status, and owner clarity.",
];
