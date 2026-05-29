import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils";
import { isStripeConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getInvoiceDetail } from "@/lib/services/verticals";

export const metadata = { title: "Invoice" };

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const detail = await getInvoiceDetail(ctx.workspace.id, id);
  if (!detail) notFound();
  const inv = detail.invoice as unknown as {
    number: string;
    status: string;
    total: number;
    amount_paid: number;
    issue_date: string;
    due_date: string | null;
    client_name: string | null;
    notes: string | null;
  };
  const lines = detail.lines as Array<{ id: string; description: string; quantity: number; unit_price: number; amount: number }>;
  const payments = detail.payments as Array<{ id: string; amount: number; method: string; status: string; received_at: string }>;

  return (
    <div className="space-y-6">
      <Link href="/app/finance/invoices" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to invoices
      </Link>
      <PageHeader
        title={`Invoice ${inv.number}`}
        subtitle={inv.client_name ?? undefined}
        actions={<Badge tone={inv.status === "paid" ? "green" : inv.status === "overdue" ? "red" : "slate"}>{inv.status}</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Line items" />
            <CardBody>
              {lines.length === 0 ? (
                <p className="text-sm text-brand-muted">No line items.</p>
              ) : (
                <table className="min-w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-brand-muted">
                    <tr><th className="py-1 text-left">Description</th><th className="py-1 text-right">Qty</th><th className="py-1 text-right">Price</th><th className="py-1 text-right">Amount</th></tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {lines.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 text-brand-ink">{l.description}</td>
                        <td className="py-2 text-right">{l.quantity}</td>
                        <td className="py-2 text-right">{formatCurrency(l.unit_price)}</td>
                        <td className="py-2 text-right">{formatCurrency(l.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="mt-4 flex justify-end border-t border-brand-border pt-3">
                <div className="text-right">
                  <div className="text-xs text-brand-muted">Total</div>
                  <div className="text-2xl font-semibold text-brand-deep">{formatCurrency(inv.total)}</div>
                  <div className="text-xs text-brand-muted">{formatCurrency(inv.amount_paid)} paid</div>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Payments" />
            <CardBody>
              {payments.length === 0 ? <p className="text-sm text-brand-muted">No payments recorded.</p> : (
                <ul className="divide-y divide-brand-border">
                  {payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-brand-ink">{formatCurrency(p.amount)} · {p.method}</span>
                      <span className="flex items-center gap-2"><Badge tone={p.status === "succeeded" || p.status === "recorded" ? "green" : "slate"}>{p.status}</Badge><span className="text-xs text-brand-muted">{new Date(p.received_at).toLocaleDateString()}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Collect payment" />
            <CardBody>
              {isStripeConfigured() ? (
                <p className="text-sm text-brand-muted">Stripe is connected. Online payment links activate with the billing webhook in Phase 7.</p>
              ) : (
                <SetupRequiredState
                  title="Online payments not configured"
                  description="Connect Stripe to send pay-by-card links. You can still record manual payments."
                  cta="Configure in /admin/settings"
                />
              )}
            </CardBody>
          </Card>
          {inv.notes ? (
            <Card><CardHeader title="Notes" /><CardBody><p className="whitespace-pre-line text-sm text-brand-ink">{inv.notes}</p></CardBody></Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
