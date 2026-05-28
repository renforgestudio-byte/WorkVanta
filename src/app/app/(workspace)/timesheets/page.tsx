import Link from "next/link";
import { Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTimesheetEntries } from "@/lib/services";
import { TimesheetDrawer } from "@/components/create/timesheet-drawer";
import { TimesheetsSubnav } from "@/components/timesheets/timesheets-subnav";

type Row = {
  id: string;
  date: string;
  hours: number;
  billable: boolean;
  project: string | null;
  description: string | null;
  approved: boolean;
};

function startOfWeek(d = new Date()) {
  const x = new Date(d);
  const dow = x.getDay();
  x.setDate(x.getDate() - dow);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default async function TimesheetsPage() {
  const ctx = await requireWorkspaceContext();
  const weekStart = startOfWeek();
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const rows = (await listTimesheetEntries(
    ctx.workspace.id,
    ctx.user.id,
    toIsoDate(weekStart),
    toIsoDate(weekEnd)
  )) as Row[];

  const totalHours = rows.reduce((s, r) => s + Number(r.hours), 0);
  const billableHours = rows
    .filter((r) => r.billable)
    .reduce((s, r) => s + Number(r.hours), 0);
  const nonBillable = totalHours - billableHours;
  const billability = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;
  const overtime = Math.max(0, totalHours - 40);

  const byProject = new Map<string, number>();
  rows.forEach((r) => {
    const k = r.project ?? "Uncategorized";
    byProject.set(k, (byProject.get(k) ?? 0) + Number(r.hours));
  });
  const topProjects = [...byProject.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const columns: Column<Row>[] = [
    {
      key: "date",
      header: "Date",
      cell: (r) => new Date(r.date).toLocaleDateString(),
    },
    { key: "project", header: "Project", cell: (r) => r.project ?? "—" },
    { key: "desc", header: "Description", cell: (r) => r.description ?? "—" },
    {
      key: "hours",
      header: "Hours",
      cell: (r) => Number(r.hours).toFixed(2),
      align: "right",
    },
    {
      key: "billable",
      header: "Billable",
      cell: (r) => (
        <Badge tone={r.billable ? "green" : "slate"}>
          {r.billable ? "Billable" : "Non-billable"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.approved ? "green" : "amber"}>
          {r.approved ? "Approved" : "Pending"}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Timesheet"
        subtitle="Hours you've logged this week."
        actions={
          <Link
            href="/app/timesheets?create=timesheet"
            className="btn-primary h-9 px-4 text-sm"
          >
            Add Time
          </Link>
        }
      />
      <TimesheetsSubnav />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Total Hours" value={totalHours.toFixed(1)} />
        <MetricCard
          label="Billable"
          value={billableHours.toFixed(1)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Non-Billable"
          value={nonBillable.toFixed(1)}
          iconBg="bg-slate-100 text-slate-700"
        />
        <MetricCard
          label="Billability"
          value={`${billability.toFixed(0)}%`}
          iconBg="bg-blue-50 text-brand-blue"
        />
        <MetricCard
          label="Overtime"
          value={overtime.toFixed(1)}
          iconBg="bg-red-50 text-red-700"
        />
        <MetricCard
          label="Projects"
          value={formatNumber(byProject.size)}
          iconBg="bg-violet-50 text-brand-violet"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(r) => r.id}
          empty={
            <EmptyState
              icon={<Timer className="h-5 w-5" />}
              title="No time logged this week"
              description="Add a time entry for work you've done on a task, project, or client."
              action={
                <Link
                  href="/app/timesheets?create=timesheet"
                  className="btn-primary"
                >
                  Add time entry
                </Link>
              }
            />
          }
        />
        <div className="space-y-4">
          <InsightPanel title="Top projects by hours">
            {topProjects.length === 0 ? (
              <p className="text-sm text-brand-muted">
                No project hours yet this week.
              </p>
            ) : (
              topProjects.map(([name, hours]) => (
                <BreakdownRow
                  key={name}
                  label={name}
                  value={`${hours.toFixed(1)}h`}
                  percent={(hours / Math.max(1, totalHours)) * 100}
                />
              ))
            )}
          </InsightPanel>
        </div>
      </div>
      <TimesheetDrawer />
    </div>
  );
}

function toIsoDate(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
