import { FileBarChart } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listOwnerStatements } from "@/lib/services/verticals";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Owner Statements" };

interface Row {
  id: string;
  period_start: string;
  period_end: string;
  gross_income: number;
  expenses: number;
  management_fee: number;
  net_disbursement: number;
  status: string;
  property_name: string | null;
}

export default async function OwnerStatementsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listOwnerStatements(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "property_name", header: "Property", cell: (r) => <span className="font-medium text-brand-ink">{r.property_name ?? "—"}</span> },
    { key: "period_start", header: "Period", cell: (r) => `${new Date(r.period_start).toLocaleDateString()} – ${new Date(r.period_end).toLocaleDateString()}` },
    { key: "gross_income", header: "Gross", cell: (r) => formatCurrency(r.gross_income) },
    { key: "net_disbursement", header: "Net to owner", cell: (r) => <span className="font-medium text-brand-deep">{formatCurrency(r.net_disbursement)}</span> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "paid" || r.status === "sent" ? "green" : "slate"}>{r.status}</Badge> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Owner Statements" subtitle="Monthly disbursement statements for property owners." />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<FileBarChart className="h-5 w-5" />} title="No statements yet" description="Owner statements summarize income, expenses, fees, and net disbursement per property." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
