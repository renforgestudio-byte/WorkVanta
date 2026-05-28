import Link from "next/link";
import { Sparkles, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AiUsageMeter } from "@/components/ai/ai-usage-meter";
import { isStripeConfigured } from "@/lib/env";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getAiUsageSnapshot } from "@/app/actions/ai-providers";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface AiAddonRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  billing_interval: string;
  included_credits: number | null;
  models_allowed: string[];
  is_enterprise_only: boolean;
  stripe_price_id: string | null;
}

export default async function AddOnsPage() {
  await requireWorkspaceContext();
  const stripeReady = isStripeConfigured();

  const [addons, usage] = await Promise.all([
    loadAddons(),
    getAiUsageSnapshot("workspace"),
  ]);

  // Active-addon detection arrives in Phase 13 (Finance) when the
  // `subscription_items` table is wired to Stripe. Until then everything
  // renders as purchasable.
  const activeSlugs = new Set<string>();

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Add-ons"
        subtitle="AI features are sold as separate add-ons. Each one ships with a monthly action allowance billed through Stripe."
      />

      {usage ? (
        <AiUsageMeter
          used={usage.current_actions}
          limit={usage.monthly_action_limit}
          tokens={usage.current_tokens}
          costCents={usage.current_cost_cents}
          alertThresholdPct={usage.alert_threshold_pct}
        />
      ) : null}

      {!stripeReady ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">Stripe is not configured</p>
          <p className="mt-1 text-xs">
            Add-on purchases are disabled until <code>STRIPE_SECRET_KEY</code>{" "}
            and a publishable key are present.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {addons.length === 0 ? (
          <div className="col-span-full card px-5 py-8 text-center text-sm text-brand-muted">
            No add-ons published yet. Super Admin can add them at{" "}
            <Link href="/admin/add-ons" className="text-brand-blue hover:underline">
              /admin/add-ons
            </Link>
            .
          </div>
        ) : (
          addons.map((addon) => {
            const isActive = activeSlugs.has(addon.slug);
            return (
              <article key={addon.id} className="card flex flex-col">
                <header className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-brand-blue" />
                      <h3 className="text-sm font-semibold text-brand-deep">
                        {addon.name}
                      </h3>
                    </div>
                    {addon.is_enterprise_only ? (
                      <span className="mt-1 inline-block rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-700">
                        Enterprise
                      </span>
                    ) : null}
                  </div>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  ) : null}
                </header>

                <div className="flex-1 px-5 py-4 text-sm">
                  {addon.description ? (
                    <p className="text-brand-ink">{addon.description}</p>
                  ) : null}

                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-brand-deep">
                      ${(addon.price / 100).toFixed(0)}
                    </span>
                    <span className="text-xs text-brand-muted">
                      / {addon.billing_interval}
                    </span>
                  </div>

                  {addon.included_credits ? (
                    <p className="mt-1 text-xs text-brand-muted">
                      {formatNumber(addon.included_credits)} actions / month
                    </p>
                  ) : null}

                  {addon.models_allowed.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {addon.models_allowed.map((m) => (
                        <span
                          key={m}
                          className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-brand-muted"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <footer className="border-t border-brand-border bg-slate-50 px-5 py-3">
                  {addon.is_enterprise_only ? (
                    <Link
                      href="/contact"
                      className="btn-secondary h-9 w-full px-3 text-xs"
                    >
                      Contact Sales
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : !stripeReady ? (
                    <button
                      type="button"
                      disabled
                      className="btn-secondary h-9 w-full cursor-not-allowed px-3 text-xs opacity-50"
                      title="Stripe is not configured"
                    >
                      Requires Stripe setup
                    </button>
                  ) : !addon.stripe_price_id ? (
                    <button
                      type="button"
                      disabled
                      className="btn-secondary h-9 w-full cursor-not-allowed px-3 text-xs opacity-50"
                      title="Super Admin must link a Stripe price for this add-on"
                    >
                      Stripe price not linked
                    </button>
                  ) : isActive ? (
                    <Link
                      href="/app/billing"
                      className="btn-secondary h-9 w-full px-3 text-xs"
                    >
                      Manage subscription
                    </Link>
                  ) : (
                    <form
                      action={`/api/billing/checkout?addon=${addon.slug}`}
                      method="post"
                    >
                      <button
                        type="submit"
                        className="btn-primary h-9 w-full px-3 text-xs"
                      >
                        Purchase
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  )}
                </footer>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

async function loadAddons(): Promise<AiAddonRow[]> {
  if (!supabaseConfigured()) return [];
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("ai_addons")
    .select(
      "id,slug,name,description,price,billing_interval,included_credits,models_allowed,is_enterprise_only,stripe_price_id"
    )
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  return ((data ?? []) as AiAddonRow[]).map((r) => ({
    ...r,
    models_allowed: Array.isArray(r.models_allowed) ? r.models_allowed : [],
  }));
}

