import { CreditCard } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listExpenses } from "@/lib/services/verticals";
import { createExpense } from "@/app/actions/finance";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Expenses" };

interface Row {
  id: string;
  category: string;
  vendor: string | null;
  description: string | null;
  amount: number;
  status: string;
  expense_date: string;
}

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listExpenses(ctx.workspace.id)) as Row[];
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  const columns: Column<Row>[] = [
    { key: "description", header: "Expense", cell: (r) => <span className="font-medium text-brand-ink">{r.description ?? r.category}</span> },
    { key: "vendor", header: "Vendor", cell: (r) => r.vendor ?? "—" },
    { key: "category", header: "Category", cell: (r) => <Badge tone="slate">{r.category}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "reimbursed" || r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "amber"}>{r.status}</Badge> },
    { key: "amount", header: "Amount", cell: (r) => formatCurrency(r.amount) },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Expenses" subtitle={`${formatCurrency(total)} total`} actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New expense</a>} />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<CreditCard className="h-5 w-5" />} title="No expenses yet" description="Log business expenses to track and reimburse." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New expense" width="md">
        <AdminForm action={async (fd) => { "use server"; await createExpense(fd); }} submitLabel="Log expense">
          <Field name="description" label="Description" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field name="category" label="Category" defaultValue="general" />
            <Field name="amount" label="Amount" type="number" required />
          </div>
          <Field name="vendor" label="Vendor" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
