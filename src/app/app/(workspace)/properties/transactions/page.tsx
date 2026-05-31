import { Handshake } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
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

export default async function TransactionsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listPropertyTransactions(ctx.workspace.id)) as unknown as Row[];

  const active = rows.filter((r) => r.status !== "closed" && r.status !== "fell_through").length;
  const closed = rows.filter((r) => r.status === "closed").length;
  const totalVolume = rows.filter((r) => r.status === "closed").reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const totalCommissions = rows.reduce((s, r) => s + Number(r.commission_amount ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "property_name",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.property_name ?? "",
      searchValue: (r) => `${r.property_name ?? ""} ${r.transaction_type}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.property_name ?? "—"}</span>,
    },
    {
      key: "transaction_type",
      header: "Type",
      sortable: true,
      sortValue: (r) => r.transaction_type,
      cell: (r) => <Badge tone="slate">{r.transaction_type.replace(/_/g, " ")}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "closed" ? "green" : r.status === "fell_through" ? "red" : "blue"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      sortValue: (r) => Number(r.amount ?? 0),
      align: "right",
      cell: (r) => (r.amount ? formatCurrency(r.amount) : "—"),
    },
    {
      key: "commission_amount",
      header: "Commission",
      sortable: true,
      sortValue: (r) => Number(r.commission_amount ?? 0),
      align: "right",
      cell: (r) => (r.commission_amount ? formatCurrency(r.commission_amount) : "—"),
    },
    {
      key: "expected_close_date",
      header: "Close",
      sortable: true,
      sortValue: (r) => r.expected_close_date ?? "",
      cell: (r) => (r.expected_close_date ? new Date(r.expected_close_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell title="Transactions" subtitle="Sales, purchases, and closings.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Active" value={formatNumber(active)} icon={<Handshake className="h-4 w-4" />} />
        <MetricCard label="Closed" value={formatNumber(closed)} icon={<Handshake className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Closed Volume" value={formatCurrency(totalVolume)} icon={<Handshake className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Total Commissions" value={formatCurrency(totalCommissions)} icon={<Handshake className="h-4 w-4" />} iconBg="bg-violet-50 text-brand-violet" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by property or type…"
        pageSize={25}
        scope="properties-transactions"
        empty={<EmptyState icon={<Handshake className="h-5 w-5" />} title="No transactions yet" description="Track deals from under-contract through closing here." />}
      />
    </DashboardShell>
  );
}
