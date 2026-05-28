import { PageHeader } from "@/components/ui/page-header";
import { TasksSubnav } from "@/components/tasks/tasks-subnav";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { BarChart3 } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTasks, getMembers } from "@/lib/services";

type Row = {
  id: string;
  status: string;
  assignee_id: string | null;
  due_date: string | null;
};

type Member = {
  id: string;
  role: string;
  profiles:
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }
    | { id: string; full_name: string | null; avatar_url: string | null; email: string }[]
    | null;
};

export default async function TeamTaskReportPage() {
  const ctx = await requireWorkspaceContext();
  const [tasksData, membersData] = await Promise.all([
    listTasks(ctx.workspace.id),
    getMembers(ctx.workspace.id),
  ]);
  const tasks = tasksData as unknown as Row[];
  const members = membersData as Member[];

  const totalTasks = tasks.length;
  const stats = members
    .map((m) => {
      const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      if (!p) return null;
      const owned = tasks.filter((t) => t.assignee_id === p.id);
      const completed = owned.filter((t) => t.status === "completed").length;
      const overdue = owned.filter(
        (t) =>
          t.status !== "completed" &&
          t.due_date &&
          new Date(t.due_date) < new Date()
      ).length;
      return {
        profile: p,
        role: m.role,
        owned: owned.length,
        completed,
        overdue,
        completionRate: owned.length
          ? Math.round((completed / owned.length) * 100)
          : 0,
      };
    })
    .filter(Boolean) as {
    profile: { id: string; full_name: string | null; avatar_url: string | null; email: string };
    role: string;
    owned: number;
    completed: number;
    overdue: number;
    completionRate: number;
  }[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Task Report"
        subtitle="Workload, overdue, and completion rate per owner."
      />
      <TasksSubnav />
      <Card>
        <CardHeader
          title="Workload by member"
          subtitle={`${formatNumber(totalTasks)} tasks across ${stats.length} member${stats.length === 1 ? "" : "s"}`}
        />
        <CardBody>
          {stats.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No members yet"
              description="Invite teammates to start tracking workload."
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="text-right">Assigned</th>
                  <th className="text-right">Completed</th>
                  <th className="text-right">Overdue</th>
                  <th className="text-right">Completion</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.profile.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={s.profile.full_name ?? s.profile.email}
                          src={s.profile.avatar_url}
                          size="xs"
                        />
                        <div>
                          <div className="font-medium text-brand-deep">
                            {s.profile.full_name ?? s.profile.email}
                          </div>
                          <div className="text-xs text-brand-muted">{s.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-right">{formatNumber(s.owned)}</td>
                    <td className="text-right text-emerald-700">
                      {formatNumber(s.completed)}
                    </td>
                    <td
                      className={
                        s.overdue > 0 ? "text-right text-red-600" : "text-right"
                      }
                    >
                      {formatNumber(s.overdue)}
                    </td>
                    <td className="text-right">{s.completionRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
