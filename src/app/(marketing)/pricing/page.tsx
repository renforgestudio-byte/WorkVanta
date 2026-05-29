import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { isStripeConfigured } from "@/lib/env";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "WorkVanta pricing for service businesses that want one operating system for CRM, delivery, finance, brand, AI, and automation.",
};

interface PricingPlan {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  monthly_price: number | null;
  annual_price: number | null;
  seat_limit: number | null;
  features_json: string[];
  is_featured: boolean;
  is_enterprise: boolean;
  sort_order: number;
}

interface AiAddon {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  billing_interval: string;
  included_credits: number | null;
  is_enterprise_only: boolean;
}

interface PricingFeature {
  key: string;
  label: string;
  category: string;
}

function formatMonthlyPrice(plan: PricingPlan, annual: boolean): string {
  if (plan.is_enterprise) return "Custom";
  const cents = annual ? plan.annual_price : plan.monthly_price;
  if (cents === null || cents === undefined) return "Custom";
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(0)}`;
}

function priceSuffix(plan: PricingPlan, annual: boolean): string {
  if (plan.is_enterprise) return "starting at $1,500/mo";
  const cents = annual ? plan.annual_price : plan.monthly_price;
  if (cents === 0) return "free forever";
  return annual ? "per month, billed yearly" : "per month";
}

function planHref(plan: PricingPlan, stripeReady: boolean): string {
  if (plan.is_enterprise) return "/contact";
  if (!stripeReady) return "/signup";
  return `/api/billing/checkout?plan=${plan.slug}`;
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ billing?: "monthly" | "annual" }>;
}) {
  const sp = await searchParams;
  const annual = sp.billing === "annual";
  const stripeReady = isStripeConfigured();
  const configured = supabaseConfigured();

  if (!configured) {
    return (
      <div className="container py-20">
        <SetupRequiredState
          title="Pricing unavailable"
          description="Supabase is not configured. Pricing is loaded from the database — set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to render this page."
        />
      </div>
    );
  }

  const supabase = await createServerClient();
  const [plansRes, addonsRes, featuresRes] = await Promise.all([
    supabase
      .from("pricing_plans")
      .select(
        "id, slug, name, tagline, monthly_price, annual_price, seat_limit, features_json, is_featured, is_enterprise, sort_order"
      )
      .eq("status", "published")
      .order("sort_order"),
    supabase
      .from("ai_addons")
      .select("id, slug, name, description, price, billing_interval, included_credits, is_enterprise_only")
      .eq("status", "published")
      .order("sort_order"),
    supabase
      .from("pricing_features")
      .select("key, label, category")
      .order("sort_order"),
  ]);

  const plans = (plansRes.data ?? []) as PricingPlan[];
  const addons = (addonsRes.data ?? []) as AiAddon[];
  const features = (featuresRes.data ?? []) as PricingFeature[];

  return (
    <div className="bg-[linear-gradient(180deg,#F8FAFC_0%,#FFFFFF_38%,#F8FAFC_100%)]">
      <section className="container py-16 md:py-20">
        <div className="mx-auto mb-9 max-w-3xl text-center">
          <div className="section-eyebrow">Pricing</div>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-brand-deep md:text-5xl">
            Replace fragmented SaaS spend with one operating system.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-brand-muted">
            Start free. Upgrade when the workspace needs more seats,
            automation, vertical modules, billing, or AI credits.
          </p>
        </div>

        <div className="mx-auto mb-10 grid max-w-4xl gap-3 sm:grid-cols-3">
          {PRICING_PROOF.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="surface-panel p-4 text-center">
                <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-brand-blue">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-sm font-semibold text-brand-deep">{item.title}</div>
                <p className="mt-1 text-xs leading-5 text-brand-muted">{item.body}</p>
              </div>
            );
          })}
        </div>

        <BillingToggle annual={annual} />

        {!stripeReady ? (
          <div className="mx-auto mb-10 max-w-3xl rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-sm text-amber-900">
            <span className="font-semibold">Checkout not yet configured.</span>{" "}
            Sign-up still works; workspaces start on the free plan until Stripe is wired up.
          </div>
        ) : null}

        {plans.length === 0 ? (
          <EmptyState
            title="Pricing pending"
            description="Pricing plans have not been published. Visit /admin/pricing to publish."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={
                  plan.is_featured
                    ? "card relative flex flex-col p-6 ring-2 ring-brand-violet/35"
                    : "card flex flex-col p-6"
                }
              >
                {plan.is_featured ? (
                  <span className="absolute -top-3 right-4 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-violet to-brand-blue px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    Most popular
                  </span>
                ) : null}
                <h2 className="text-lg font-semibold text-brand-deep">{plan.name}</h2>
                {plan.tagline ? (
                  <p className="mt-1 min-h-10 text-sm leading-5 text-brand-muted">{plan.tagline}</p>
                ) : (
                  <p className="mt-1 min-h-10 text-sm leading-5 text-brand-muted">
                    A focused workspace tier for getting started.
                  </p>
                )}
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tracking-tight text-brand-deep">
                    {formatMonthlyPrice(plan, annual)}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-brand-muted">{priceSuffix(plan, annual)}</div>
                <Link
                  href={planHref(plan, stripeReady)}
                  className={
                    plan.is_featured ? "btn-primary mt-5 w-full" : "btn-secondary mt-5 w-full"
                  }
                >
                  {plan.is_enterprise ? "Talk to sales" : "Start workspace"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-brand-ink">
                  {plan.features_json.map((featureKey) => {
                    const feature = features.find((f) => f.key === featureKey);
                    return (
                      <li key={featureKey} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{feature?.label ?? featureKey}</span>
                      </li>
                    );
                  })}
                  {plan.seat_limit !== null ? (
                    <li className="flex items-start gap-2 text-brand-muted">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {plan.seat_limit === 1
                        ? "1 seat"
                        : `Up to ${plan.seat_limit} seats`}
                    </li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {addons.length > 0 ? (
        <section className="border-y border-slate-200/80 bg-white py-16">
          <div className="container">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <div className="section-eyebrow text-brand-violet">
                AI add-ons
              </div>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
                Add AI only when it creates leverage.
              </h2>
              <p className="mt-2 text-brand-muted">
                Each add-on bills per workspace and includes a monthly credit pool.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {addons.map((addon) => (
                <div key={addon.id} className="card p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-brand-violet" />
                    <h3 className="text-sm font-semibold text-brand-deep">{addon.name}</h3>
                  </div>
                  <p className="text-sm leading-6 text-brand-muted">{addon.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-2xl font-semibold text-brand-deep">
                      {addon.is_enterprise_only
                        ? "Custom"
                        : `$${(addon.price / 100).toFixed(0)}`}
                    </span>
                    {!addon.is_enterprise_only ? (
                      <span className="text-xs text-brand-muted">/ workspace / {addon.billing_interval}</span>
                    ) : null}
                  </div>
                  {addon.included_credits ? (
                    <div className="mt-1 text-xs text-brand-muted">
                      Includes {addon.included_credits.toLocaleString()} credits/mo
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="container grid gap-8 py-16 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <div className="section-eyebrow">Plan confidence</div>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-brand-deep">
            Common buying questions, answered before they stall the signup.
          </h2>
          <p className="mt-3 text-brand-muted">
            WorkVanta keeps setup honest: unavailable integrations show setup
            states, and paid checkout only appears when Stripe is configured.
          </p>
        </div>
        <div className="grid gap-3">
          {PRICING_FAQS.map((faq) => (
            <details key={faq.question} className="group rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-brand-deep">
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-brand-blue" />
                  {faq.question}
                </span>
                <span className="text-brand-blue transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-brand-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-brand-navy py-16 text-white">
        <div className="container grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">
              Start with the tier that matches today. Scale when the workspace earns it.
            </h2>
            <p className="mt-2 max-w-2xl text-slate-300">
              Create a workspace, invite the right people, and expand into CRM,
              operations, brand, billing, and AI as the team grows.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link href="/signup" className="btn-primary h-11 px-6">
              Start free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="btn-secondary h-11 border-white/20 bg-white/5 px-6 text-white hover:bg-white/10">
              Talk to sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function BillingToggle({ annual }: { annual: boolean }) {
  return (
    <div className="mb-10 flex justify-center">
      <div className="inline-flex rounded-full border border-brand-border bg-white p-1 text-sm">
        <Link
          href="/pricing"
          scroll={false}
          className={
            !annual
              ? "rounded-full bg-brand-deep px-4 py-1.5 text-white"
              : "rounded-full px-4 py-1.5 text-brand-muted hover:text-brand-ink"
          }
        >
          Monthly
        </Link>
        <Link
          href="/pricing?billing=annual"
          scroll={false}
          className={
            annual
              ? "rounded-full bg-brand-deep px-4 py-1.5 text-white"
              : "rounded-full px-4 py-1.5 text-brand-muted hover:text-brand-ink"
          }
        >
          Annual <span className="ml-1 text-xs opacity-80">Save 20%</span>
        </Link>
      </div>
    </div>
  );
}

const PRICING_PROOF = [
  {
    icon: Zap,
    title: "Start small",
    body: "Free signup stays available even before checkout is configured.",
  },
  {
    icon: BadgeCheck,
    title: "Upgrade by need",
    body: "Plans unlock seats, modules, automation, billing, and workspace scale.",
  },
  {
    icon: ShieldCheck,
    title: "No pretend setup",
    body: "Disconnected billing, AI, and integrations show honest setup states.",
  },
];

const PRICING_FAQS = [
  {
    question: "Can I start without Stripe checkout?",
    answer:
      "Yes. If Stripe is not configured, plan buttons route to signup and the workspace starts on the free path until billing is connected.",
  },
  {
    question: "Do AI features have to be bundled into every plan?",
    answer:
      "No. AI add-ons are separate so teams can add credit pools only when they are ready to use AI workflows.",
  },
  {
    question: "Which plan should a service business choose first?",
    answer:
      "Start with the tier that covers your seat count and core modules. Upgrade when you need more automation, vertical depth, billing, or enterprise support.",
  },
];
