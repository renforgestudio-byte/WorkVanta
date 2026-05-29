import Link from "next/link";
import { Target } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listLeads } from "@/lib/services";
import { LeadDrawer } from "@/components/create/lead-drawer";
import { SavedViews } from "@/components/shared/saved-views";
import { LeadsActionBar } from "@/components/leads/leads-action-bar";

type Lead = {
  id: string;
  source: string | null;
  status: string;
  score: number;
  estimated_value: number;
  notes: string | null;
  created_at: string;
  contacts:
    | { first_name: string | null; last_name: string | null; email: string | null; phone: string | null }
    | { first_name: string | null; last_name: string | null; email: string | null; phone: string | null }[]
    | null;
};

export default async function LeadsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listLeads(ctx.workspace.id)) as unknown as Lead[];

  const total = rows.length;
  const qualified = rows.filter((r) => r.status === "qualified").length;
  const newCount = rows.filter((r) => r.status === "new").length;
  const totalValue = rows.reduce(
    (s, r) => s + Number(r.estimated_value ?? 0),
    0
  );

  // Right-rail insights computed from the rows already fetched (no extra query).
  const STATUS_META = [
    { key: "new", label: "New", color: "#2563EB" },
    { key: "contacted", label: "Contacted", color: "#5B2BFF" },
    { key: "qualified", label: "Qualified", color: "#16C7D9" },
    { key: "converted", label: "Converted", color: "#16A34A" },
    { key: "lost", label: "Lost", color: "#94A3B8" },
  ];
  const statusBreakdown = STATUS_META.map((m) => ({
    ...m,
    count: rows.filter((r) => r.status === m.key).length,
  })).filter((m) => m.count > 0);

  const sourceCounts = new Map<string, number>();
  for (const r of rows) {
    const key = r.source?.trim() || "Unknown";
    sourceCounts.set(key, (sourceCounts.get(key) ?? 0) + 1);
  }
  const topSources = Array.from(sourceCounts.entries())
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      sortValue: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        return c ? [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "" : "";
      },
      searchValue: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        return [c?.first_name, c?.last_name, c?.email, c?.phone].filter(Boolean).join(" ");
      },
      cell: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        return (
          <div>
            <div className="font-medium text-brand-deep">
              {c
                ? [c.first_name, c.last_name].filter(Boolean).join(" ") ||
                  c.email ||
                  "Untitled lead"
                : "Untitled lead"}
            </div>
            {c?.email ? (
              <div className="text-xs text-brand-muted">{c.email}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "source",
      header: "Source",
      sortable: true,
      sortValue: (l) => l.source ?? "",
      searchValue: (l) => l.source ?? "",
      cell: (l) => l.source ?? "—",
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (l) => l.status,
      searchValue: (l) => l.status,
      cell: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: "score",
      header: "Score",
      sortable: true,
      sortValue: (l) => l.score,
      cell: (l) => formatNumber(l.score),
      align: "right",
    },
    {
      key: "value",
      header: "Estimated value",
      sortable: true,
      sortValue: (l) => Number(l.estimated_value ?? 0),
      cell: (l) => formatCurrency(Number(l.estimated_value ?? 0)),
      align: "right",
    },
    {
      key: "created",
      header: "Created",
      sortable: true,
      sortValue: (l) => l.created_at,
      cell: (l) => new Date(l.created_at).toLocaleDateString(),
    },
  ];

  return (
    <DashboardShell
      title="Leads"
      subtitle="Capture, score, and qualify your inbound and outbound leads."
      actions={<LeadsActionBar />}
      right={
        total === 0 ? undefined : (
          <div className="space-y-6">
            <InsightPanel title="Leads by status">
              {statusBreakdown.map((s) => (
                <BreakdownRow
                  key={s.key}
                  label={s.label}
                  value={formatNumber(s.count)}
                  swatch={s.color}
                  percent={(s.count / total) * 100}
                />
              ))}
            </InsightPanel>
            <InsightPanel title="Top sources">
              {topSources.length > 0 ? (
                topSources.map((s) => (
                  <BreakdownRow
                    key={s.source}
                    label={s.source}
                    value={formatNumber(s.count)}
                    percent={(s.count / total) * 100}
                  />
                ))
              ) : (
                <p className="text-sm text-brand-muted">No source data yet.</p>
              )}
            </InsightPanel>
          </div>
        )
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Leads" value={formatNumber(total)} />
        <MetricCard label="New" value={formatNumber(newCount)} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Qualified" value={formatNumber(qualified)} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Pipeline value" value={formatCurrency(totalValue)} iconBg="bg-violet-50 text-brand-violet" />
      </div>

      <SavedViews scope="leads" />

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search leads by name, email, source…"
        pageSize={25}
        scope="leads"
        empty={
          <EmptyState
            icon={<Target className="h-5 w-5" />}
            title="No leads yet"
            description="Capture leads from forms, Meta Lead Ads, or import a CSV."
            action={
              <Link href="/app/leads?create=lead" className="btn-primary">
                Add lead
              </Link>
            }
          />
        }
      />
      <LeadDrawer />
    </DashboardShell>
  );
}
