import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/ui/metric-card";
import { isStripeConfigured } from "@/lib/env";
import { SetupRequiredState } from "@/components/ui/empty-state";

export const metadata = { title: "Billing health" };

interface SubRow {
  id: string;
  workspace_id: string;
  plan: string;
  status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end?: string | null;
  workspace?: { name: string; slug: string } | null;
}

export default async function AdminBillingPage() {
  const supabase = await createServerClient();
  const stripeConfigured = isStripeConfigured();

  const [subs, invoices] = await Promise.all([
    supabase
      .from("subscriptions")
      .select(
        "id, workspace_id, plan, status, stripe_customer_id, stripe_subscription_id, current_period_end, workspace:workspaces(name, slug)"
      )
      .order("status")
      .limit(500),
    supabase
      .from("billing_invoices")
      .select("id, amount_cents, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const rows = ((subs.data ?? []) as unknown) as SubRow[];

  const activeCount = rows.filter((s) => s.status === "active").length;
  const pastDueCount = rows.filter((s) => s.status === "past_due").length;
  const cancelledCount = rows.filter((s) => s.status === "canceled" || s.status === "cancelled").length;
  const totalInvoiceCents = (invoices.data ?? []).reduce(
    (sum, i) => sum + ((i as { amount_cents: number }).amount_cents ?? 0),
    0
  );

  const columns: Column<SubRow>[] = [
    {
      key: "workspace",
      header: "Workspace",
      cell: (r) => {
        const w = Array.isArray(r.workspace) ? r.workspace[0] : r.workspace;
        return (
          <div>
            <div className="font-medium text-brand-ink">{w?.name ?? r.workspace_id.slice(0, 8)}</div>
            <div className="text-xs text-brand-muted">{w?.slug ? `/${w.slug}` : "—"}</div>
          </div>
        );
      },
    },
    { key: "plan", header: "Plan", cell: (r) => <Badge tone="blue">{r.plan}</Badge> },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge
          tone={
            r.status === "active"
              ? "green"
              : r.status === "past_due"
                ? "red"
                : r.status === "canceled" || r.status === "cancelled"
                  ? "slate"
                  : "amber"
          }
        >
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "stripe",
      header: "Stripe customer",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.stripe_customer_id ?? "—"}
        </span>
      ),
    },
    {
      key: "renews",
      header: "Renews",
      cell: (r) =>
        r.current_period_end
          ? new Date(r.current_period_end).toLocaleDateString()
          : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Billing health"
        description="Read-only view of subscriptions and invoices across all tenants."
      />

      {!stripeConfigured ? (
        <SetupRequiredState
          title="Stripe not configured"
          description="STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are not set. Subscription state below comes from the local DB only — sync with Stripe will not happen until keys are configured."
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active subscriptions" value={activeCount.toLocaleString()} />
        <MetricCard label="Past due" value={pastDueCount.toLocaleString()} />
        <MetricCard label="Cancelled" value={cancelledCount.toLocaleString()} />
        <MetricCard
          label="Invoices (last 50)"
          value={`$${(totalInvoiceCents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
        />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-brand-deep">Subscriptions</h2>
        {subs.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            {subs.error.message}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No subscriptions yet"
            description="Subscriptions are created when a workspace upgrades from Starter."
          />
        ) : (
          <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
        )}
      </div>
    </div>
  );
}
