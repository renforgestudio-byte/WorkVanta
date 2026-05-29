import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listPayrollRuns } from "@/lib/services/verticals";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Payroll" };

interface Row {
  id: string;
  period_start: string;
  period_end: string;
  status: string;
  total_gross: number;
  total_net: number;
  headcount: number;
}

export default async function PayrollPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listPayrollRuns(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "period_start", header: "Period", cell: (r) => `${new Date(r.period_start).toLocaleDateString()} – ${new Date(r.period_end).toLocaleDateString()}` },
    { key: "headcount", header: "Headcount", cell: (r) => r.headcount },
    { key: "total_gross", header: "Gross", cell: (r) => formatCurrency(r.total_gross) },
    { key: "total_net", header: "Net", cell: (r) => formatCurrency(r.total_net) },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "paid" ? "green" : r.status === "approved" ? "blue" : "slate"}>{r.status}</Badge> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Payroll" subtitle="Pay runs by period." />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No payroll runs yet" description="Payroll runs summarize gross/net pay per period. Provider integration lands in a later phase." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
