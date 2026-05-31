import { FileSpreadsheet } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listEstimates } from "@/lib/services/verticals";

export const metadata = { title: "Estimates" };

interface Row {
  id: string;
  number: string;
  status: string;
  amount: number;
  valid_until: string | null;
  client_name: string | null;
}

export default async function EstimatesPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listEstimates(ctx.workspace.id)) as unknown as Row[];

  const accepted = rows.filter((r) => r.status === "accepted").length;
  const pending = rows.filter((r) => r.status === "draft" || r.status === "sent").length;
  const totalValue = rows.reduce((s, r) => s + Number(r.amount ?? 0), 0);
  const acceptedValue = rows.filter((r) => r.status === "accepted").reduce((s, r) => s + Number(r.amount ?? 0), 0);

  const columns: Column<Row>[] = [
    {
      key: "number",
      header: "Estimate",
      sortable: true,
      sortValue: (r) => r.number,
      searchValue: (r) => `${r.number} ${r.client_name ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.number}</span>,
    },
    {
      key: "client_name",
      header: "Client",
      sortable: true,
      sortValue: (r) => r.client_name ?? "",
      cell: (r) => r.client_name ?? "—",
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "accepted" ? "green" : r.status === "declined" ? "red" : r.status === "sent" ? "blue" : "slate"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      sortValue: (r) => Number(r.amount ?? 0),
      align: "right",
      cell: (r) => formatCurrency(r.amount),
    },
    {
      key: "valid_until",
      header: "Valid until",
      sortable: true,
      sortValue: (r) => r.valid_until ?? "",
      cell: (r) => (r.valid_until ? new Date(r.valid_until).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Estimates"
      subtitle="Quotes and bids sent to clients."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Estimates" value={formatNumber(rows.length)} icon={<FileSpreadsheet className="h-4 w-4" />} />
        <MetricCard label="Pending" value={formatNumber(pending)} icon={<FileSpreadsheet className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
        <MetricCard label="Accepted" value={formatNumber(accepted)} icon={<FileSpreadsheet className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Accepted Value" value={formatCurrency(acceptedValue)} hint={`of ${formatCurrency(totalValue)} total`} icon={<FileSpreadsheet className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by number or client…"
        pageSize={25}
        scope="field-service-estimates"
        empty={
          <EmptyState
            icon={<FileSpreadsheet className="h-5 w-5" />}
            title="No estimates yet"
            description="Send branded estimates to win more jobs."
          />
        }
      />
    </DashboardShell>
  );
}
