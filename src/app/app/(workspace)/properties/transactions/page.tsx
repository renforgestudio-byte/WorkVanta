import { Handshake } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPropertyTransactions } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Transactions" };

interface Row {
  id: string;
  transaction_type: string;
  status: string;
  amount: number | null;
  commission_amount: number | null;
  expected_close_date: string | null;
  property_name: string | null;
}

export default async function TransactionsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listPropertyTransactions(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "property_name", header: "Property", cell: (r) => <span className="font-medium text-brand-ink">{r.property_name ?? "—"}</span> },
    { key: "transaction_type", header: "Type", cell: (r) => <Badge tone="slate">{r.transaction_type.replace(/_/g, " ")}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "closed" ? "green" : r.status === "fell_through" ? "red" : "blue"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "amount", header: "Amount", cell: (r) => (r.amount ? formatCurrency(r.amount) : "—") },
    { key: "commission_amount", header: "Commission", cell: (r) => (r.commission_amount ? formatCurrency(r.commission_amount) : "—") },
    { key: "expected_close_date", header: "Close", cell: (r) => (r.expected_close_date ? new Date(r.expected_close_date).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Transactions" subtitle="Sales, purchases, and closings." />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Handshake className="h-5 w-5" />} title="No transactions yet" description="Track deals from under-contract through closing here." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
