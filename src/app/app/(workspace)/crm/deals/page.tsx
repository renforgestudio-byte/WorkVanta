import Link from "next/link";
import { Briefcase } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listDeals } from "@/lib/services";
import { DealDrawer } from "@/components/create/deal-drawer";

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

  const openDeals = rows.filter((d) => d.status === "open");
  const wonDeals = rows.filter((d) => d.status === "won");
  const lostDeals = rows.filter((d) => d.status === "lost");
  const openValue = openDeals.reduce((s, d) => s + Number(d.value ?? 0), 0);
  const wonValue = wonDeals.reduce((s, d) => s + Number(d.value ?? 0), 0);

  const stageCounts = new Map<string, { count: number; value: number }>();
  for (const d of rows) {
    const key = d.stage_name ?? "No stage";
    const prev = stageCounts.get(key) ?? { count: 0, value: 0 };
    stageCounts.set(key, { count: prev.count + 1, value: prev.value + Number(d.value ?? 0) });
  }
  const byStage = Array.from(stageCounts.entries())
    .map(([stage, data]) => ({ stage, ...data }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const ownerCounts = new Map<string, number>();
  for (const d of rows) {
    const key = d.owner_name ?? "Unassigned";
    ownerCounts.set(key, (ownerCounts.get(key) ?? 0) + 1);
  }
  const byOwner = Array.from(ownerCounts.entries())
    .map(([owner, count]) => ({ owner, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const columns: Column<DealRow>[] = [
    {
      key: "title",
      header: "Deal",
      sortable: true,
      sortValue: (d) => d.title,
      searchValue: (d) => [d.title, d.stage_name, d.owner_name, d.status].filter(Boolean).join(" "),
      cell: (d) => (
        <Link href={`/app/crm/deals/${d.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {d.title}
        </Link>
      ),
    },
    {
      key: "stage_name",
      header: "Stage",
      sortable: true,
      sortValue: (d) => d.stage_name ?? "",
      cell: (d) => (d.stage_name ? <Badge tone="blue">{d.stage_name}</Badge> : "—"),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (d) => d.status,
      cell: (d) => (
        <Badge tone={d.status === "won" ? "green" : d.status === "lost" ? "red" : "slate"}>
          {d.status}
        </Badge>
      ),
    },
    {
      key: "value",
      header: "Value",
      sortable: true,
      sortValue: (d) => Number(d.value ?? 0),
      cell: (d) => formatCurrency(d.value ?? 0),
      align: "right",
    },
    {
      key: "owner_name",
      header: "Owner",
      sortable: true,
      sortValue: (d) => d.owner_name ?? "",
      cell: (d) => d.owner_name ?? "—",
    },
    {
      key: "expected_close_date",
      header: "Close",
      sortable: true,
      sortValue: (d) => d.expected_close_date ?? "",
      cell: (d) => (d.expected_close_date ? new Date(d.expected_close_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Deals"
      subtitle="Track every opportunity from first contact to close."
      actions={
        <div className="flex items-center gap-2">
          <Link href="/app/crm/pipeline" className="btn-secondary h-9 px-3 text-sm">
            Pipeline board
          </Link>
          <Link href="/app/crm/deals?create=deal" className="btn-primary h-9 px-3 text-sm">
            New deal
          </Link>
        </div>
      }
      right={
        rows.length === 0 ? undefined : (
          <div className="space-y-6">
            {byStage.length > 0 && (
              <InsightPanel title="By stage">
                {byStage.map((s) => (
                  <BreakdownRow
                    key={s.stage}
                    label={s.stage}
                    value={formatCurrency(s.value)}
                    percent={openValue > 0 ? (s.value / openValue) * 100 : 0}
                  />
                ))}
              </InsightPanel>
            )}
            {byOwner.length > 0 && (
              <InsightPanel title="By owner">
                {byOwner.map((o) => (
                  <BreakdownRow
                    key={o.owner}
                    label={o.owner}
                    value={formatNumber(o.count)}
                    percent={rows.length > 0 ? (o.count / rows.length) * 100 : 0}
                  />
                ))}
              </InsightPanel>
            )}
          </div>
        )
      }
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricCard label="Open deals" value={formatNumber(openDeals.length)} />
        <MetricCard
          label="Open pipeline"
          value={formatCurrency(openValue)}
          iconBg="bg-blue-50 text-brand-blue"
        />
        <MetricCard
          label="Won"
          value={formatNumber(wonDeals.length)}
          hint={formatCurrency(wonValue)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Lost"
          value={formatNumber(lostDeals.length)}
          iconBg="bg-red-50 text-red-600"
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No deals yet"
          description="Create a deal from the pipeline board or by converting a lead."
          action={
            <Link href="/app/crm/deals?create=deal" className="btn-primary">
              New deal
            </Link>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(d) => d.id}
          searchable
          searchPlaceholder="Search deals…"
          pageSize={25}
          scope="deals"
        />
      )}
      <DealDrawer />
    </DashboardShell>
  );
}
