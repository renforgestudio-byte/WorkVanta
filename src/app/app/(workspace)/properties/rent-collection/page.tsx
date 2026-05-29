import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listRentPayments } from "@/lib/services/verticals";
import { recordRentPayment } from "@/app/actions/real-estate";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Rent Collection" };

interface Row {
  id: string;
  amount: number;
  due_date: string;
  paid_date: string | null;
  status: string;
  tenant_name: string | null;
}

export default async function RentCollectionPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listRentPayments(ctx.workspace.id)) as unknown as Row[];
  const outstanding = rows.filter((r) => r.status !== "paid" && r.status !== "waived").reduce((s, r) => s + Number(r.amount), 0);

  const columns: Column<Row>[] = [
    { key: "tenant_name", header: "Tenant", cell: (r) => <span className="font-medium text-brand-ink">{r.tenant_name ?? "—"}</span> },
    { key: "amount", header: "Amount", cell: (r) => formatCurrency(r.amount) },
    { key: "due_date", header: "Due", cell: (r) => new Date(r.due_date).toLocaleDateString() },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "paid" ? "green" : r.status === "late" ? "red" : "amber"}>{r.status}</Badge> },
    {
      key: "_action",
      header: "",
      cell: (r) =>
        r.status !== "paid" ? (
          <form action={async (fd) => { "use server"; await recordRentPayment(fd); }}>
            <input type="hidden" name="id" value={r.id} />
            <button type="submit" className="text-xs font-medium text-brand-blue hover:underline">Mark paid</button>
          </form>
        ) : (
          <span className="text-xs text-brand-muted">{r.paid_date ? new Date(r.paid_date).toLocaleDateString() : "Paid"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Rent Collection" subtitle={`${formatCurrency(outstanding)} outstanding`} />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<Wallet className="h-5 w-5" />} title="No rent due yet" description="Rent payments are generated from active leases." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
