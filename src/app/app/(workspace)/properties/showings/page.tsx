import { CalendarClock } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listShowings } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Showings" };

interface Row {
  id: string;
  scheduled_at: string;
  status: string;
  feedback: string | null;
  property_name: string | null;
}

export default async function ShowingsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listShowings(ctx.workspace.id)) as unknown as Row[];

  const scheduled = rows.filter((r) => r.status === "scheduled" || r.status === "confirmed").length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const cancelled = rows.filter((r) => r.status === "cancelled" || r.status === "no_show").length;

  const columns: Column<Row>[] = [
    {
      key: "property_name",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.property_name ?? "",
      searchValue: (r) => `${r.property_name ?? ""} ${r.feedback ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.property_name ?? "—"}</span>,
    },
    {
      key: "scheduled_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.scheduled_at,
      cell: (r) => new Date(r.scheduled_at).toLocaleString(),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "blue"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "feedback",
      header: "Feedback",
      cell: (r) => <span className="line-clamp-1 text-sm text-brand-muted">{r.feedback ?? "—"}</span>,
    },
  ];

  return (
    <DashboardShell title="Showings" subtitle="Scheduled property tours and their outcomes.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Scheduled" value={formatNumber(scheduled)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Completed" value={formatNumber(completed)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Cancelled / No-show" value={formatNumber(cancelled)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
      </div>
      <PropertiesSubnav />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by property or feedback…"
        pageSize={25}
        scope="properties-showings"
        empty={<EmptyState icon={<CalendarClock className="h-5 w-5" />} title="No showings scheduled" description="Schedule a showing from a property to coordinate tours." />}
      />
    </DashboardShell>
  );
}
