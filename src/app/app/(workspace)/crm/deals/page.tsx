import Link from "next/link";
import {
  Briefcase,
  TrendingUp,
  DollarSign,
  CheckCircle2,
  XCircle,
  Eye,
  Edit,
  Trash2,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusFilter } from "@/components/ui/status-filter";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricGrid } from "@/components/ui/metric-grid";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { RowActions } from "@/components/ui/row-actions";
import { StatusTabs } from "@/components/ui/status-tabs";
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
  owner_avatar?: string | null;
}

/** Colour close date — red if past, amber if ≤7 days, blue otherwise */
function CloseDate({ iso }: { iso: string | null | undefined }) {
  if (!iso) return <span className="text-brand-muted">—</span>;
  const d = new Date(iso);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  const cls =
    diffDays < 0
      ? "font-semibold text-red-600"
      : diffDays <= 7
      ? "font-semibold text-amber-600"
      : "text-brand-ink";
  return (
    <span className={cls}>
      {d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
    </span>
  );
}

export default async function CrmDealsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireWorkspaceContext();
  const rows = (await listDeals(ctx.workspace.id)) as DealRow[];
  const sp = searchParams ? await searchParams : {};
  const activeStatus = typeof sp?.status === "string" ? sp.status : "all";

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

  const statusTabs = [
    { value: "all", label: "All Deals", count: rows.length },
    { value: "open", label: "Open", count: openDeals.length },
    { value: "won", label: "Won", count: wonDeals.length },
    { value: "lost", label: "Lost", count: lostDeals.length },
  ].filter((t) => t.value === "all" || t.count > 0);

  // Secondary "owner" facet (functional, URL-driven via StatusFilter)
  const ownerParam = typeof sp?.owner === "string" ? sp.owner : "";
  const selectedOwners = new Set(ownerParam.split(",").filter(Boolean));
  const ownerOptions = Array.from(ownerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([owner]) => ({ value: owner, label: owner }));

  const filtered = rows.filter((d) => {
    if (activeStatus !== "all" && d.status !== activeStatus) return false;
    if (selectedOwners.size > 0) {
      const owner = d.owner_name ?? "Unassigned";
      if (!selectedOwners.has(owner)) return false;
    }
    return true;
  });

  const columns: Column<DealRow>[] = [
    {
      key: "title",
      header: "Deal",
      sortable: true,
      sortValue: (d) => d.title,
      searchValue: (d) => [d.title, d.stage_name, d.owner_name, d.status].filter(Boolean).join(" "),
      cell: (d) => (
        <Link
          href={`/app/crm/deals/${d.id}`}
          className="group font-semibold text-brand-deep hover:text-brand-blue"
        >
          {d.title}
        </Link>
      ),
    },
    {
      key: "stage_name",
      header: "Stage",
      sortable: true,
      sortValue: (d) => d.stage_name ?? "",
      cell: (d) =>
        d.stage_name ? (
          <Badge tone="blue">{d.stage_name}</Badge>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (d) => d.status,
      cell: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: "value",
      header: "Value",
      sortable: true,
      sortValue: (d) => Number(d.value ?? 0),
      cell: (d) =>
        Number(d.value ?? 0) > 0 ? (
          <span className="font-semibold tabular-nums text-brand-deep">
            {formatCurrency(Number(d.value))}
          </span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
      align: "right",
    },
    {
      key: "owner_name",
      header: "Owner",
      sortable: true,
      sortValue: (d) => d.owner_name ?? "",
      cell: (d) =>
        d.owner_name ? (
          <div className="flex items-center gap-2">
            <Avatar name={d.owner_name} src={d.owner_avatar} size="xs" />
            <span className="text-sm text-brand-ink">{d.owner_name}</span>
          </div>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "expected_close_date",
      header: "Close Date",
      sortable: true,
      sortValue: (d) => d.expected_close_date ?? "",
      cell: (d) => <CloseDate iso={d.expected_close_date} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: "w-12",
      cell: (d) => (
        <RowActions
          actions={[
            { label: "View deal", href: `/app/crm/deals/${d.id}`, icon: <Eye className="h-3.5 w-3.5" /> },
            { label: "Edit", href: `/app/crm/deals/${d.id}?edit=1`, icon: <Edit className="h-3.5 w-3.5" /> },
            { label: "Delete", destructive: true, icon: <Trash2 className="h-3.5 w-3.5" /> },
          ]}
        />
      ),
    },
  ];

  return (
    <DashboardShell
      title="Deals"
      subtitle="Track every opportunity from first contact to close."
      actions={
        <div className="flex items-center gap-2">
          <Link href="/app/crm/pipeline" className="btn-secondary h-9 px-3 text-sm">
            Pipeline view
          </Link>
          <Link href="/app/crm/deals?create=deal" className="btn-primary h-9 px-3 text-sm">
            + New Deal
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
      <MetricGrid
        metrics={[
          {
            label: "Open Deals",
            value: formatNumber(openDeals.length),
            icon: <Briefcase className="h-5 w-5" />,
            iconBg: "bg-blue-100 text-blue-600",
            sparklineColor: "#2563EB",
          },
          {
            label: "Open Pipeline",
            value: formatCurrency(openValue),
            icon: <DollarSign className="h-5 w-5" />,
            iconBg: "bg-violet-100 text-violet-600",
            sparklineColor: "#7C3AED",
          },
          {
            label: "Won",
            value: formatNumber(wonDeals.length),
            hint: formatCurrency(wonValue),
            icon: <CheckCircle2 className="h-5 w-5" />,
            iconBg: "bg-emerald-100 text-emerald-600",
            sparklineColor: "#10B981",
          },
          {
            label: "Lost",
            value: formatNumber(lostDeals.length),
            icon: <XCircle className="h-5 w-5" />,
            iconBg: "bg-red-100 text-red-600",
            sparklineColor: "#EF4444",
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(d) => d.id}
        searchable
        searchPlaceholder="Search deals by title, stage, owner…"
        pageSize={25}
        scope="deals"
        exportable
        searchParams={sp}
        entityLabel="deals"
        statusTabs={<StatusTabs tabs={statusTabs} paramName="status" allValue="all" />}
        toolbarActions={
          ownerOptions.length > 0 ? (
            <StatusFilter
              options={ownerOptions}
              paramName="owner"
              mode="multi"
              allLabel="All owners"
            />
          ) : undefined
        }
        empty={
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
        }
      />
      <DealDrawer />
    </DashboardShell>
  );
}
