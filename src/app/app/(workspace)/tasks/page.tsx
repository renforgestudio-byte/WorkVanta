import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { TasksSubnav } from "@/components/tasks/tasks-subnav";
import { TasksView, type TaskRow } from "@/components/tasks/tasks-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTasks } from "@/lib/services";
import { TaskDrawer } from "@/components/create/task-drawer";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const sp = await searchParams;
  const rows = (await listTasks(ctx.workspace.id)) as unknown as TaskRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks Dashboard"
        subtitle="Workspace-wide task health, status, and priority signals."
        actions={
          <Link
            href="/app/tasks?create=task"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Task
          </Link>
        }
      />
      <TasksSubnav />
      <TasksView
        rows={rows}
        tab={sp.tab ?? "all"}
        basePath="/app/tasks"
        newHref="/app/tasks?create=task"
      />
      <TaskDrawer />
    </div>
  );
}
