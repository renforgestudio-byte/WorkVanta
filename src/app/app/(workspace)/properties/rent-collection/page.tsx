import { Wallet } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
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

export default async function RentCollectionPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listRentPayments(ctx.workspace.id)) as unknown as Row[];

  const outstanding = rows.filter((r) => r.status !== "paid" && r.status !== "waived").reduce((s, r) => s + Number(r.amount), 0);
  const paid = rows.filter((r) => r.status === "paid").length;
  const late = rows.filter((r) => r.status === "late").length;
  const collected = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);

  const columns: Column<Row>[] = [
    {
      key: "tenant_name",
      header: "Tenant",
      sortable: true,
      sortValue: (r) => r.tenant_name ?? "",
      searchValue: (r) => r.tenant_name ?? "",
      cell: (r) => <span className="font-medium text-brand-ink">{r.tenant_name ?? "—"}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      sortValue: (r) => Number(r.amount),
      align: "right",
      cell: (r) => formatCurrency(r.amount),
    },
    {
      key: "due_date",
      header: "Due",
      sortable: true,
      sortValue: (r) => r.due_date,
      cell: (r) => new Date(r.due_date).toLocaleDateString(),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => <Badge tone={r.status === "paid" ? "green" : r.status === "late" ? "red" : "amber"}>{r.status}</Badge>,
    },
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
    <DashboardShell title="Rent Collection" subtitle="Track payments due and collected across all leases.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Outstanding" value={formatCurrency(outstanding)} icon={<Wallet className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Collected" value={formatCurrency(collected)} icon={<Wallet className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Paid" value={formatNumber(paid)} icon={<Wallet className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Late" value={formatNumber(late)} icon={<Wallet className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by tenant…"
        pageSize={25}
        scope="properties-rent-collection"
        empty={<EmptyState icon={<Wallet className="h-5 w-5" />} title="No rent due yet" description="Rent payments are generated from active leases." />}
      />
    </DashboardShell>
  );
}
