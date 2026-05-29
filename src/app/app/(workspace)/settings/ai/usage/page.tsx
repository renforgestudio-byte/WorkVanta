import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { AiUsageMeter } from "@/components/ai/ai-usage-meter";
import { EmptyState } from "@/components/ui/empty-state";
import { Sparkles } from "lucide-react";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { createServerClient } from "@/lib/supabase/server";
import { AI_FEATURE_LABELS, type AiFeatureKey } from "@/lib/ai/feature-keys";

export const metadata = { title: "AI Usage" };

interface UsageRow {
  monthly_action_limit: number | null;
  current_actions: number;
  current_tokens: number;
  current_cost_cents: number;
  current_period_start: string | null;
  current_period_end: string | null;
}

interface EventRow {
  id: string;
  feature_key: string;
  provider_slug: string | null;
  model_slug: string | null;
  total_tokens: number | null;
  estimated_cost_cents: number | null;
  succeeded: boolean;
  created_at: string;
}

export default async function AiUsagePage() {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const [{ data: limit }, { data: events }] = await Promise.all([
    supabase
      .from("ai_usage_limits")
      .select(
        "monthly_action_limit,current_actions,current_tokens,current_cost_cents,current_period_start,current_period_end"
      )
      .eq("workspace_id", ctx.workspace.id)
      .eq("scope", "workspace")
      .maybeSingle(),
    supabase
      .from("ai_usage_events")
      .select("id,feature_key,provider_slug,model_slug,total_tokens,estimated_cost_cents,succeeded,created_at")
      .eq("workspace_id", ctx.workspace.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const u = limit as UsageRow | null;
  const rows = (events ?? []) as EventRow[];

  // Per-feature breakdown.
  const byFeature = new Map<string, { count: number; tokens: number; cost: number }>();
  for (const e of rows) {
    const b = byFeature.get(e.feature_key) ?? { count: 0, tokens: 0, cost: 0 };
    b.count += 1;
    b.tokens += Number(e.total_tokens ?? 0);
    b.cost += Number(e.estimated_cost_cents ?? 0);
    byFeature.set(e.feature_key, b);
  }
  const featureRows = [...byFeature.entries()].sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="AI usage and cost for this workspace." />
      <SettingsSubnav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <AiUsageMeter
            used={u?.current_actions ?? 0}
            limit={u?.monthly_action_limit ?? null}
            tokens={u?.current_tokens ?? undefined}
            costCents={u?.current_cost_cents ?? undefined}
          />
          {u?.current_period_end ? (
            <p className="mt-2 text-xs text-brand-muted">
              Period resets {new Date(u.current_period_end).toLocaleDateString()}.{" "}
              <Link href="/app/billing/add-ons" className="text-brand-blue underline">
                Manage AI add-ons
              </Link>
            </p>
          ) : null}
        </div>

        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="border-b border-brand-border px-5 py-3 text-sm font-semibold text-brand-deep">
              By feature
            </div>
            {featureRows.length === 0 ? (
              <div className="p-4 text-sm text-brand-muted">No usage in the recent window.</div>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
                  <tr><th className="px-4 py-2 text-left">Feature</th><th className="px-4 py-2 text-right">Actions</th><th className="px-4 py-2 text-right">Tokens</th><th className="px-4 py-2 text-right">Cost</th></tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {featureRows.map(([key, b]) => (
                    <tr key={key}>
                      <td className="px-4 py-2 text-brand-ink">{AI_FEATURE_LABELS[key as AiFeatureKey] ?? key}</td>
                      <td className="px-4 py-2 text-right">{b.count}</td>
                      <td className="px-4 py-2 text-right">{b.tokens.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right">${(b.cost / 100).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-3 text-sm font-semibold text-brand-deep">
          Recent AI requests
        </div>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="No AI requests yet"
            description="Usage from the assistant, drafts, and other AI features will appear here."
          />
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
              <tr><th className="px-4 py-2 text-left">Feature</th><th className="px-4 py-2 text-left">Model</th><th className="px-4 py-2 text-right">Tokens</th><th className="px-4 py-2 text-right">Cost</th><th className="px-4 py-2 text-left">When</th></tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rows.slice(0, 50).map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2 text-brand-ink">{AI_FEATURE_LABELS[e.feature_key as AiFeatureKey] ?? e.feature_key}</td>
                  <td className="px-4 py-2 text-brand-muted">{e.model_slug ?? e.provider_slug ?? "—"}</td>
                  <td className="px-4 py-2 text-right">{(e.total_tokens ?? 0).toLocaleString()}</td>
                  <td className="px-4 py-2 text-right">${((e.estimated_cost_cents ?? 0) / 100).toFixed(2)}</td>
                  <td className="px-4 py-2 text-xs text-brand-muted">{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
