import { FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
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

export default async function EstimatesPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listEstimates(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "number", header: "Estimate", cell: (r) => <span className="font-medium text-brand-ink">{r.number}</span> },
    { key: "client_name", header: "Client", cell: (r) => r.client_name ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "accepted" ? "green" : r.status === "declined" ? "red" : r.status === "sent" ? "blue" : "slate"}>{r.status}</Badge> },
    { key: "amount", header: "Amount", cell: (r) => formatCurrency(r.amount) },
    { key: "valid_until", header: "Valid until", cell: (r) => (r.valid_until ? new Date(r.valid_until).toLocaleDateString() : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Estimates" subtitle="Quotes and bids sent to clients." />
      {rows.length === 0 ? (
        <EmptyState icon={<FileSpreadsheet className="h-5 w-5" />} title="No estimates yet" description="Send branded estimates to win more jobs." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
