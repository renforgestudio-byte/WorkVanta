import Link from "next/link";
import { Receipt } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listInvoices } from "@/lib/services/verticals";
import { createInvoice } from "@/app/actions/finance";
import { FinanceSubnav } from "@/components/finance/finance-subnav";

export const metadata = { title: "Invoices" };

interface Row {
  id: string;
  number: string;
  status: string;
  total: number;
  amount_paid: number;
  issue_date: string;
  due_date: string | null;
  client_name: string | null;
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listInvoices(ctx.workspace.id)) as unknown as Row[];
  const outstanding = rows.filter((r) => r.status !== "paid" && r.status !== "void").reduce((s, r) => s + (Number(r.total) - Number(r.amount_paid)), 0);

  const columns: Column<Row>[] = [
    { key: "number", header: "Invoice", cell: (r) => <Link href={`/app/finance/invoices/${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">{r.number}</Link> },
    { key: "client_name", header: "Client", cell: (r) => r.client_name ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "paid" ? "green" : r.status === "overdue" ? "red" : r.status === "sent" ? "blue" : "slate"}>{r.status}</Badge> },
    { key: "total", header: "Total", cell: (r) => formatCurrency(r.total) },
    { key: "due_date", header: "Due", cell: (r) => (r.due_date ? new Date(r.due_date).toLocaleDateString() : "—") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        subtitle={`${formatCurrency(outstanding)} outstanding`}
        actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New invoice</a>}
      />
      <FinanceSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Receipt className="h-5 w-5" />} title="No invoices yet" description="Create an invoice to bill a client." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New invoice" width="md">
        <AdminForm action={async (fd) => { "use server"; await createInvoice(fd); }} submitLabel="Create invoice">
          <Field name="number" label="Invoice number" required hint="e.g. INV-1001" />
          <Field name="total" label="Total amount" type="number" required />
          <Field name="due_date" label="Due date" type="date" />
          <Select name="status" label="Status" options={[{ value: "draft", label: "Draft" }, { value: "sent", label: "Sent" }, { value: "paid", label: "Paid" }]} defaultValue="draft" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
