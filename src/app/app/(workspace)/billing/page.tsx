import Link from "next/link";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { MetricCard } from "@/components/ui/metric-card";
import { Badge } from "@/components/ui/badge";
import { SetupRequiredState, EmptyState } from "@/components/ui/empty-state";
import { DataTable, type Column } from "@/components/ui/data-table";
import { formatCurrency } from "@/lib/utils";
import { isStripeConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getSubscription } from "@/lib/services";

type Invoice = {
  id: string;
  number: string | null;
  amount_due: number | null;
  currency: string | null;
  status: string | null;
  issued_at: string | null;
  invoice_pdf: string | null;
};

export default async function BillingPage() {
  const ctx = await requireWorkspaceContext();
  const stripeReady = isStripeConfigured();
  const { subscription, invoices } = await getSubscription(ctx.workspace.id);

  const planName = subscription?.plan ?? "free";
  const status = subscription?.status ?? "active";

  const columns: Column<Invoice>[] = [
    { key: "num", header: "Invoice", cell: (i) => i.number ?? i.id.slice(0, 8) },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      cell: (i) =>
        formatCurrency(Number(i.amount_due ?? 0), i.currency ?? "USD"),
    },
    {
      key: "status",
      header: "Status",
      cell: (i) => <Badge tone={i.status === "paid" ? "green" : "amber"}>{i.status ?? "pending"}</Badge>,
    },
    {
      key: "issued",
      header: "Issued",
      cell: (i) =>
        i.issued_at ? new Date(i.issued_at).toLocaleDateString() : "—",
    },
    {
      key: "pdf",
      header: "PDF",
      cell: (i) =>
        i.invoice_pdf ? (
          <a className="text-brand-blue" href={i.invoice_pdf} target="_blank" rel="noreferrer">
            Download
          </a>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Plan"
        subtitle="Manage your subscription, payment method, and usage."
        actions={
          stripeReady ? (
            <Link
              href="/api/billing/portal"
              className="btn-primary h-9 px-4 text-sm"
            >
              Manage subscription
            </Link>
          ) : null
        }
      />

      {!stripeReady ? (
        <SetupRequiredState
          title="Stripe not configured"
          description="Add STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY to enable real billing. Until then, all workspaces remain on the free plan."
          cta="See Stripe docs →"
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Current plan" value={planName.toUpperCase()} />
        <MetricCard
          label="Status"
          value={<Badge tone={status === "active" ? "green" : "amber"}>{status}</Badge>}
        />
        <MetricCard
          label="Renewal"
          value={
            subscription?.current_period_end
              ? new Date(subscription.current_period_end).toLocaleDateString()
              : "—"
          }
        />
        <MetricCard
          label="Stripe customer"
          value={subscription?.stripe_customer_id ?? "Not provisioned"}
        />
      </div>

      <Card>
        <CardHeader
          title="Plan"
          subtitle="Switch or upgrade your plan from the marketing pricing page."
          action={
            <Link href="/pricing" className="text-sm font-medium text-brand-blue">
              View plans →
            </Link>
          }
        />
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-3">
            {["Starter", "Pro", "Enterprise"].map((p) => (
              <div
                key={p}
                className="rounded-xl border border-brand-border p-4 text-sm"
              >
                <div className="font-medium text-brand-deep">{p}</div>
                <div className="text-xs text-brand-muted">
                  {p === planName.toUpperCase() ||
                  p.toLowerCase() === planName
                    ? "Current plan"
                    : "Available"}
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Invoices" subtitle="Past Stripe invoices for this workspace" />
        <CardBody>
          <DataTable
            columns={columns}
            rows={invoices as Invoice[]}
            getRowKey={(i) => i.id}
            empty={
              <EmptyState
                icon={<CreditCard className="h-5 w-5" />}
                title="No invoices yet"
                description="Invoices will appear here after the first billing cycle."
              />
            }
          />
        </CardBody>
      </Card>
    </div>
  );
}
