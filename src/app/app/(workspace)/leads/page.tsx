import Link from "next/link";
import {
  Target,
  TrendingUp,
  Users,
  Zap,
  DollarSign,
  Edit,
  Eye,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusFilter } from "@/components/ui/status-filter";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricGrid } from "@/components/ui/metric-grid";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Avatar } from "@/components/ui/avatar";
import { RowActions } from "@/components/ui/row-actions";
import { StatusTabs } from "@/components/ui/status-tabs";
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
  follow_up_date?: string | null;
  contacts:
    | { first_name: string | null; last_name: string | null; email: string | null; phone: string | null }
    | { first_name: string | null; last_name: string | null; email: string | null; phone: string | null }[]
    | null;
};

/** Colour a date cell: red if past, amber if today, blue if future */
function DateCell({ iso }: { iso: string | null | undefined }) {
  if (!iso) return <span className="text-brand-muted">—</span>;
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isPast = d < today;
  const isToday = d.toDateString() === new Date().toDateString();
  return (
    <span
      className={
        isPast
          ? "font-semibold text-red-600"
          : isToday
          ? "font-semibold text-amber-600"
          : "font-medium text-brand-blue"
      }
    >
      {d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
    </span>
  );
}

/** Small score pill */
function ScorePill({ score }: { score: number }) {
  const bg =
    score >= 80
      ? "bg-emerald-50 text-emerald-700"
      : score >= 50
      ? "bg-blue-50 text-brand-blue"
      : "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${bg}`}>
      {score}
    </span>
  );
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireWorkspaceContext();
  const rows = (await listLeads(ctx.workspace.id)) as unknown as Lead[];
  const sp = searchParams ? await searchParams : {};
  const activeStatus = typeof sp?.status === "string" ? sp.status : "all";

  const total = rows.length;
  const qualified = rows.filter((r) => r.status === "qualified").length;
  const newCount = rows.filter((r) => r.status === "new").length;
  const totalValue = rows.reduce((s, r) => s + Number(r.estimated_value ?? 0), 0);
  const converted = rows.filter((r) => r.status === "converted").length;

  // Right-rail insight breakdowns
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

  // Status tab strip + filter
  const statusTabs = [
    { value: "all", label: "All Leads", count: total },
    ...STATUS_META.map((m) => ({
      value: m.key,
      label: m.label,
      count: rows.filter((r) => r.status === m.key).length,
    })).filter((t) => t.count > 0),
  ];

  // Secondary "source" facet (functional, URL-driven via StatusFilter)
  const sourceParam = typeof sp?.source === "string" ? sp.source : "";
  const selectedSources = new Set(sourceParam.split(",").filter(Boolean));
  const sourceOptions = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([source]) => ({ value: source, label: source }));

  const filtered = rows.filter((r) => {
    if (activeStatus !== "all" && r.status !== activeStatus) return false;
    if (selectedSources.size > 0) {
      const src = r.source?.trim() || "Unknown";
      if (!selectedSources.has(src)) return false;
    }
    return true;
  });

  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: "Lead",
      sortable: true,
      sortValue: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        return c ? [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "" : "";
      },
      searchValue: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        return [c?.first_name, c?.last_name, c?.email, c?.phone, l.source].filter(Boolean).join(" ");
      },
      cell: (l) => {
        const c = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
        const name = c
          ? [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || "Untitled lead"
          : "Untitled lead";
        return (
          <Link
            href={`/app/leads/${l.id}`}
            className="group flex items-center gap-3 hover:opacity-80"
          >
            <Avatar name={name} size="sm" />
            <div className="min-w-0">
              <div className="truncate font-semibold text-brand-deep group-hover:text-brand-blue">
                {name}
              </div>
              {c?.email ? (
                <div className="truncate text-xs text-brand-muted">{c.email}</div>
              ) : null}
            </div>
          </Link>
        );
      },
    },
    {
      key: "source",
      header: "Source",
      sortable: true,
      sortValue: (l) => l.source ?? "",
      cell: (l) =>
        l.source ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {l.source}
          </span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (l) => l.status,
      cell: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: "score",
      header: "Score",
      sortable: true,
      sortValue: (l) => l.score,
      cell: (l) => <ScorePill score={l.score} />,
      align: "center",
    },
    {
      key: "value",
      header: "Est. Value",
      sortable: true,
      sortValue: (l) => Number(l.estimated_value ?? 0),
      cell: (l) =>
        Number(l.estimated_value ?? 0) > 0 ? (
          <span className="font-semibold tabular-nums text-brand-deep">
            {formatCurrency(Number(l.estimated_value))}
          </span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
      align: "right",
    },
    {
      key: "follow_up",
      header: "Follow-up",
      sortable: true,
      sortValue: (l) => l.follow_up_date ?? l.created_at,
      cell: (l) => <DateCell iso={l.follow_up_date ?? null} />,
    },
    {
      key: "created",
      header: "Created",
      sortable: true,
      sortValue: (l) => l.created_at,
      cell: (l) => (
        <span className="text-xs text-brand-muted">
          {new Date(l.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: "w-12",
      cell: (l) => (
        <RowActions
          actions={[
            { label: "View lead", href: `/app/leads/${l.id}`, icon: <Eye className="h-3.5 w-3.5" /> },
            { label: "Edit", href: `/app/leads/${l.id}?edit=1`, icon: <Edit className="h-3.5 w-3.5" /> },
            { label: "Delete", destructive: true, icon: <Trash2 className="h-3.5 w-3.5" /> },
          ]}
        />
      ),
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
      {/* KPI cards */}
      <MetricGrid
        metrics={[
          {
            label: "Total Leads",
            value: formatNumber(total),
            icon: <Users className="h-5 w-5" />,
            iconBg: "bg-blue-100 text-blue-600",
            sparklinePoints: [newCount, qualified, converted, total],
            sparklineColor: "#2563EB",
          },
          {
            label: "New",
            value: formatNumber(newCount),
            icon: <Zap className="h-5 w-5" />,
            iconBg: "bg-sky-100 text-sky-600",
            sparklineColor: "#0EA5E9",
          },
          {
            label: "Qualified",
            value: formatNumber(qualified),
            icon: <TrendingUp className="h-5 w-5" />,
            iconBg: "bg-emerald-100 text-emerald-600",
            sparklineColor: "#10B981",
          },
          {
            label: "Pipeline Value",
            value: formatCurrency(totalValue),
            icon: <DollarSign className="h-5 w-5" />,
            iconBg: "bg-violet-100 text-violet-600",
            sparklineColor: "#7C3AED",
          },
        ]}
      />

      <SavedViews scope="leads" />

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search leads by name, email, source…"
        pageSize={25}
        scope="leads"
        exportable
        searchParams={sp}
        entityLabel="leads"
        statusTabs={
          <StatusTabs
            tabs={statusTabs}
            paramName="status"
            allValue="all"
          />
        }
        toolbarActions={
          sourceOptions.length > 0 ? (
            <StatusFilter
              options={sourceOptions}
              paramName="source"
              mode="multi"
              allLabel="All sources"
            />
          ) : undefined
        }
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
