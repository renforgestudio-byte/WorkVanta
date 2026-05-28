import Link from "next/link";
import { Briefcase } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listDeals } from "@/lib/services";

export const metadata = { title: "Deals" };

interface DealRow {
  id: string;
  title: string;
  value: number | null;
  status: string;
  expected_close_date: string | null;
  stage_name: string | null;
  owner_name: string | null;
}

export default async function CrmDealsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listDeals(ctx.workspace.id)) as DealRow[];
  const totalValue = rows
    .filter((d) => d.status === "open")
    .reduce((s, d) => s + Number(d.value ?? 0), 0);

  const columns: Column<DealRow>[] = [
    {
      key: "title",
      header: "Deal",
      cell: (d) => (
        <Link href={`/app/deals/${d.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {d.title}
        </Link>
      ),
    },
    { key: "stage_name", header: "Stage", cell: (d) => (d.stage_name ? <Badge tone="blue">{d.stage_name}</Badge> : "—") },
    {
      key: "status",
      header: "Status",
      cell: (d) => <Badge tone={d.status === "won" ? "green" : d.status === "lost" ? "red" : "slate"}>{d.status}</Badge>,
    },
    { key: "value", header: "Value", cell: (d) => formatCurrency(d.value ?? 0) },
    { key: "owner_name", header: "Owner", cell: (d) => d.owner_name ?? "—" },
    {
      key: "expected_close_date",
      header: "Close",
      cell: (d) => (d.expected_close_date ? new Date(d.expected_close_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deals"
        subtitle={`${rows.length} deals · ${formatCurrency(totalValue)} open pipeline`}
        actions={
          <Link href="/app/pipeline" className="btn-secondary h-9 px-3 text-sm">
            Pipeline board
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No deals yet"
          description="Create a deal from the pipeline board or by converting a lead."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(d) => d.id} />
      )}
    </div>
  );
}
