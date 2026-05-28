import { CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { TimesheetsSubnav } from "@/components/timesheets/timesheets-subnav";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTimesheetApprovals } from "@/lib/services";
import { ApprovalRow } from "@/components/timesheets/approval-row";

type Row = {
  id: string;
  date: string;
  hours: number;
  billable: boolean;
  project: string | null;
  description: string | null;
  user_id: string;
  profiles:
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }[]
    | null;
};

export default async function TimesheetApprovalsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listTimesheetApprovals(ctx.workspace.id)) as Row[];
  const canApprove =
    ctx.role === "owner" || ctx.role === "admin" || ctx.role === "manager";

  const totalHours = rows.reduce((s, r) => s + Number(r.hours), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        subtitle="Time entries waiting for manager approval."
      />
      <TimesheetsSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Pending entries" value={String(rows.length)} />
        <MetricCard
          label="Hours awaiting approval"
          value={totalHours.toFixed(1)}
          iconBg="bg-amber-50 text-amber-700"
        />
        <MetricCard
          label="Your role"
          value={canApprove ? "Approver" : "View only"}
          iconBg="bg-violet-50 text-brand-violet"
        />
      </div>

      <Card>
        <CardHeader title="Pending approvals" subtitle={`${rows.length} entries`} />
        <CardBody>
          {rows.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Nothing to approve"
              description="As teammates submit time entries, they'll appear here for review."
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Date</th>
                  <th>Project</th>
                  <th className="text-right">Hours</th>
                  <th>Type</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
                  if (!p) return null;
                  return (
                    <ApprovalRow
                      key={r.id}
                      entry={{
                        id: r.id,
                        date: r.date,
                        hours: Number(r.hours),
                        billable: r.billable,
                        project: r.project,
                        description: r.description,
                        profile: p,
                      }}
                      canApprove={canApprove}
                    />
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
