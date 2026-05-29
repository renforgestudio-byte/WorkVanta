import { FileCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listClaims } from "@/lib/services/verticals";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Claims" };

interface Row {
  id: string;
  claim_number: string | null;
  claim_type: string;
  status: string;
  amount: number | null;
  payer: string | null;
  submitted_date: string | null;
}

export default async function ClaimsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listClaims(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "claim_number", header: "Claim #", cell: (r) => <span className="font-medium text-brand-ink">{r.claim_number ?? "—"}</span> },
    { key: "claim_type", header: "Type", cell: (r) => <Badge tone="slate">{r.claim_type}</Badge> },
    { key: "payer", header: "Payer", cell: (r) => r.payer ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "paid" || r.status === "approved" ? "green" : r.status === "denied" ? "red" : "amber"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "amount", header: "Amount", cell: (r) => (r.amount ? formatCurrency(r.amount) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Claims" subtitle="Insurance and reimbursement claims." />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<FileCheck className="h-5 w-5" />} title="No claims yet" description="Track claims from submission through payment or appeal." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
