import Link from "next/link";
import { ListTodo } from "lucide-react";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { StatusBadge, PriorityBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { TabBar } from "@/components/ui/tabs";
import { formatNumber } from "@/lib/utils";

export type TaskRow = {
  id: string;
  title: string;
  status: string;
  priority: string;
  project: string | null;
  assignee_id: string | null;
  due_date: string | null;
  created_at: string;
  profiles:
    | { full_name: string | null; avatar_url: string | null }
    | { full_name: string | null; avatar_url: string | null }[]
    | null;
};

interface Props {
  rows: TaskRow[];
  tab: string;
  basePath: string;
  showAssignee?: boolean;
  newHref: string;
}

const STATUS_ORDER = ["todo", "in_progress", "in_review", "completed"];

export function TasksView({
  rows,
  tab,
  basePath,
  showAssignee = true,
  newHref,
}: Props) {
  const counts = {
    total: rows.length,
    todo: rows.filter((r) => r.status === "todo").length,
    in_progress: rows.filter((r) => r.status === "in_progress").length,
    in_review: rows.filter((r) => r.status === "in_review").length,
    completed: rows.filter((r) => r.status === "completed").length,
    overdue: rows.filter(
      (r) =>
        r.status !== "completed" &&
        r.due_date !== null &&
        new Date(r.due_date) < new Date()
    ).length,
  };

  const visible = rows.filter((r) => {
    if (tab === "all") return true;
    if (tab === "overdue") {
      return (
        r.status !== "completed" &&
        r.due_date !== null &&
        new Date(r.due_date) < new Date()
      );
    }
    return r.status === tab;
  });

  const byPriority = {
    urgent: rows.filter((r) => r.priority === "urgent").length,
    high: rows.filter((r) => r.priority === "high").length,
    medium: rows.filter((r) => r.priority === "medium").length,
    low: rows.filter((r) => r.priority === "low").length,
  };

  const columns: Column<TaskRow>[] = [
    {
      key: "title",
      header: "Task",
      cell: (t) => (
        <div className="space-y-0.5">
          <div className="font-medium text-brand-deep">{t.title}</div>
          {t.project ? (
            <div className="text-xs text-brand-muted">{t.project}</div>
          ) : null}
        </div>
      ),
    },
    ...(showAssignee
      ? [
          {
            key: "assignee",
            header: "Assignee",
            cell: (t: TaskRow) => {
              const p = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles;
              return p ? (
                <div className="flex items-center gap-2">
                  <Avatar name={p.full_name} src={p.avatar_url} size="xs" />
                  <span className="text-sm">
                    {p.full_name ?? "Unassigned"}
                  </span>
                </div>
              ) : (
                <span className="text-brand-muted">Unassigned</span>
              );
            },
          },
        ]
      : []),
    {
      key: "priority",
      header: "Priority",
      cell: (t) => <PriorityBadge priority={t.priority} />,
    },
    {
      key: "status",
      header: "Status",
      cell: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: "due",
      header: "Due",
      cell: (t) =>
        t.due_date ? (
          <span
            className={
              new Date(t.due_date) < new Date() && t.status !== "completed"
                ? "text-red-600"
                : "text-brand-ink"
            }
          >
            {new Date(t.due_date).toLocaleDateString()}
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Total Tasks" value={formatNumber(counts.total)} />
        <MetricCard
          label="To Do"
          value={formatNumber(counts.todo)}
          iconBg="bg-slate-100 text-slate-700"
        />
        <MetricCard
          label="In Progress"
          value={formatNumber(counts.in_progress)}
          iconBg="bg-blue-50 text-brand-blue"
        />
        <MetricCard
          label="In Review"
          value={formatNumber(counts.in_review)}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Completed"
          value={formatNumber(counts.completed)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Overdue"
          value={formatNumber(counts.overdue)}
          iconBg="bg-red-50 text-red-700"
        />
      </div>

      <TabBar
        basePath={basePath}
        tabs={[
          { key: "all", label: "All Tasks", count: counts.total },
          { key: "todo", label: "To Do", count: counts.todo },
          { key: "in_progress", label: "In Progress", count: counts.in_progress },
          { key: "in_review", label: "In Review", count: counts.in_review },
          { key: "completed", label: "Completed", count: counts.completed },
          { key: "overdue", label: "Overdue", count: counts.overdue },
        ]}
        activeKey={tab}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <DataTable
          columns={columns}
          rows={visible}
          getRowKey={(r) => r.id}
          empty={
            <EmptyState
              icon={<ListTodo className="h-5 w-5" />}
              title="No tasks here"
              description="Create your first task or pull tasks from a connected integration."
              action={
                <Link href={newHref} className="btn-primary">
                  Create task
                </Link>
              }
            />
          }
        />
        <div className="space-y-4">
          <InsightPanel title="Tasks by Status">
            {STATUS_ORDER.map((s) => (
              <BreakdownRow
                key={s}
                label={s.replace(/_/g, " ")}
                value={counts[s as keyof typeof counts] as number}
                percent={
                  counts.total > 0
                    ? ((counts[s as keyof typeof counts] as number) /
                        counts.total) *
                      100
                    : 0
                }
                swatch={
                  s === "todo"
                    ? "#94A3B8"
                    : s === "in_progress"
                      ? "#2563EB"
                      : s === "in_review"
                        ? "#5B2BFF"
                        : "#16A34A"
                }
              />
            ))}
          </InsightPanel>
          <InsightPanel title="Tasks by Priority">
            <BreakdownRow
              label="Urgent"
              value={byPriority.urgent}
              swatch="#EF4444"
              percent={(byPriority.urgent / Math.max(1, counts.total)) * 100}
            />
            <BreakdownRow
              label="High"
              value={byPriority.high}
              swatch="#F59E0B"
              percent={(byPriority.high / Math.max(1, counts.total)) * 100}
            />
            <BreakdownRow
              label="Medium"
              value={byPriority.medium}
              swatch="#2563EB"
              percent={(byPriority.medium / Math.max(1, counts.total)) * 100}
            />
            <BreakdownRow
              label="Low"
              value={byPriority.low}
              swatch="#94A3B8"
              percent={(byPriority.low / Math.max(1, counts.total)) * 100}
            />
          </InsightPanel>
        </div>
      </div>
    </div>
  );
}
