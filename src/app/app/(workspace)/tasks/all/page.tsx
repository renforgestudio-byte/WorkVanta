import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { TasksSubnav } from "@/components/tasks/tasks-subnav";
import { TasksView, type TaskRow } from "@/components/tasks/tasks-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listTasks } from "@/lib/services";
import { TaskDrawer } from "@/components/create/task-drawer";

export default async function AllTasksPage({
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
        title="All Tasks"
        subtitle="Every task in this workspace, across owners and projects."
        actions={
          <Link
            href="/app/tasks/all?create=task"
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
        basePath="/app/tasks/all"
        newHref="/app/tasks/all?create=task"
      />
      <TaskDrawer />
    </div>
  );
}
