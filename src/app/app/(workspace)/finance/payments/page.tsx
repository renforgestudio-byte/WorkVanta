import { Banknote } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPayments } from "@/lib/services/verticals";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Payments" };

interface Row {
  id: string;
  amount: number;
  method: string;
  status: string;
  reference: string | null;
  received_at: string;
  invoice_number: string | null;
}

export default async function PaymentsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listPayments(ctx.workspace.id)) as unknown as Row[];
  const total = rows.filter((r) => r.status === "succeeded" || r.status === "recorded").reduce((s, r) => s + Number(r.amount), 0);
  const columns: Column<Row>[] = [
    { key: "amount", header: "Amount", cell: (r) => <span className="font-medium text-brand-ink">{formatCurrency(r.amount)}</span> },
    { key: "invoice_number", header: "Invoice", cell: (r) => r.invoice_number ?? "—" },
    { key: "method", header: "Method", cell: (r) => <Badge tone="slate">{r.method}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "succeeded" || r.status === "recorded" ? "green" : r.status === "failed" ? "red" : "amber"}>{r.status}</Badge> },
    { key: "received_at", header: "Received", cell: (r) => new Date(r.received_at).toLocaleDateString() },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Payments" subtitle={`${formatCurrency(total)} received`} />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Banknote className="h-5 w-5" />} title="No payments yet" description="Payments recorded against invoices appear here." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
