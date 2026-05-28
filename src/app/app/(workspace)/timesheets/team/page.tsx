import { Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { TimesheetsSubnav } from "@/components/timesheets/timesheets-subnav";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTeamTimesheets } from "@/lib/services";

type Row = {
  id: string;
  date: string;
  hours: number;
  billable: boolean;
  project: string | null;
  description: string | null;
  user_id: string;
  approved: boolean;
  approved_at: string | null;
  profiles:
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }[]
    | null;
};

function startOfWeek(d = new Date()) {
  const x = new Date(d);
  const dow = x.getDay();
  x.setDate(x.getDate() - dow);
  x.setHours(0, 0, 0, 0);
  return x;
}
function toIso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default async function TeamTimesheetsPage() {
  const ctx = await requireWorkspaceContext();
  const weekStart = startOfWeek();
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const rows = (await listTeamTimesheets(
    ctx.workspace.id,
    toIso(weekStart),
    toIso(weekEnd)
  )) as Row[];

  const totals = rows.reduce(
    (acc, r) => {
      acc.total += Number(r.hours);
      if (r.billable) acc.billable += Number(r.hours);
      acc.byUser[r.user_id] = (acc.byUser[r.user_id] ?? 0) + Number(r.hours);
      return acc;
    },
    { total: 0, billable: 0, byUser: {} as Record<string, number> }
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Timesheets"
        subtitle="Hours logged across every member this week."
      />
      <TimesheetsSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total hours" value={totals.total.toFixed(1)} />
        <MetricCard
          label="Billable hours"
          value={totals.billable.toFixed(1)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Active members"
          value={String(Object.keys(totals.byUser).length)}
          iconBg="bg-violet-50 text-brand-violet"
        />
      </div>

      <Card>
        <CardHeader title="This week" subtitle={`${rows.length} entries`} />
        <CardBody>
          {rows.length === 0 ? (
            <EmptyState
              icon={<Timer className="h-5 w-5" />}
              title="No team time logged this week"
              description="As teammates add time entries, they'll appear here."
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Date</th>
                  <th>Project</th>
                  <th className="text-right">Hours</th>
                  <th>Billable</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={p?.full_name ?? p?.email ?? ""}
                            src={p?.avatar_url ?? null}
                            size="xs"
                          />
                          <span>{p?.full_name ?? p?.email ?? "—"}</span>
                        </div>
                      </td>
                      <td>{new Date(r.date).toLocaleDateString()}</td>
                      <td>{r.project ?? "—"}</td>
                      <td className="text-right">{Number(r.hours).toFixed(2)}</td>
                      <td>
                        <Badge tone={r.billable ? "green" : "slate"}>
                          {r.billable ? "Billable" : "Non-billable"}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={r.approved ? "green" : "amber"}>
                          {r.approved ? "Approved" : "Pending"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
