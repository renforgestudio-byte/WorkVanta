import Link from "next/link";
import { Target } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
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

  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: "Name",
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
    { key: "source", header: "Source", cell: (l) => l.source ?? "—" },
    {
      key: "status",
      header: "Status",
      cell: (l) => <StatusBadge status={l.status} />,
    },
    {
      key: "score",
      header: "Score",
      cell: (l) => formatNumber(l.score),
      align: "right",
    },
    {
      key: "value",
      header: "Estimated value",
      cell: (l) => formatCurrency(Number(l.estimated_value ?? 0)),
      align: "right",
    },
    {
      key: "created",
      header: "Created",
      cell: (l) => new Date(l.created_at).toLocaleDateString(),
    },
  ];

  return (
    <DashboardShell title="Leads" subtitle="Capture, score, and qualify your inbound and outbound leads." actions={<LeadsActionBar /> }>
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
