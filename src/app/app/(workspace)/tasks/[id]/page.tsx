import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Flag } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getTaskDetail,
  listComments,
  listInternalNotes,
  getMembers,
} from "@/lib/services";

export const metadata = { title: "Task detail" };

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const task = (await getTaskDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        title: string;
        description: string | null;
        status: string;
        priority: string | null;
        project: string | null;
        due_date: string | null;
        assignee_id: string | null;
        profiles:
          | { full_name: string | null; avatar_url: string | null; email: string | null }
          | { full_name: string | null; avatar_url: string | null; email: string | null }[]
          | null;
      }
    | null;
  if (!task) notFound();

  const [comments, notes, members] = await Promise.all([
    listComments(ctx.workspace.id, "task", id),
    listInternalNotes(ctx.workspace.id, "task", id),
    getMembers(ctx.workspace.id),
  ]);

  const assignee = Array.isArray(task.profiles) ? task.profiles[0] : task.profiles;
  const memberOptions = (members as Array<{
    profiles: { id: string; full_name: string | null } | { id: string; full_name: string | null }[] | null;
  }>)
    .map((m) => (Array.isArray(m.profiles) ? m.profiles[0] : m.profiles))
    .filter((p): p is { id: string; full_name: string | null } => Boolean(p))
    .map((p) => ({ id: p.id, name: p.full_name ?? "Teammate" }));

  const revalidate = `/app/tasks/${id}`;

  return (
    <div className="space-y-6">
      <Link
        href="/app/tasks"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to tasks
      </Link>

      <PageHeader
        title={task.title}
        actions={<StatusBadge status={task.status} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-brand-deep">Description</h3>
            <p className="mt-2 whitespace-pre-line text-sm text-brand-ink">
              {task.description || (
                <span className="text-brand-muted">No description.</span>
              )}
            </p>
          </div>

          <div className="card p-5">
            <CommentThread
              entityType="task"
              entityId={task.id}
              members={memberOptions}
              initialComments={comments}
              currentUserId={ctx.user.id}
              revalidatePath={revalidate}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold text-brand-deep">Details</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-brand-muted">Status</dt>
                <dd>
                  <StatusBadge status={task.status} />
                </dd>
              </div>
              {task.priority ? (
                <div className="flex items-center justify-between">
                  <dt className="text-brand-muted">Priority</dt>
                  <dd>
                    <Badge
                      tone={
                        task.priority === "high" || task.priority === "urgent"
                          ? "red"
                          : task.priority === "medium"
                            ? "amber"
                            : "slate"
                      }
                    >
                      <span className="inline-flex items-center gap-1">
                        <Flag className="h-3 w-3" />
                        {task.priority}
                      </span>
                    </Badge>
                  </dd>
                </div>
              ) : null}
              {task.project ? (
                <div className="flex items-center justify-between">
                  <dt className="text-brand-muted">Project</dt>
                  <dd className="text-brand-ink">{task.project}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between">
                <dt className="text-brand-muted">Assignee</dt>
                <dd className="text-brand-ink">
                  {assignee?.full_name ?? assignee?.email ?? "Unassigned"}
                </dd>
              </div>
              {task.due_date ? (
                <div className="flex items-center justify-between">
                  <dt className="text-brand-muted">Due</dt>
                  <dd className="inline-flex items-center gap-1 text-brand-ink">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {new Date(task.due_date).toLocaleDateString()}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <InternalNoteBox
            entityType="task"
            entityId={task.id}
            initialNotes={notes}
            currentUserId={ctx.user.id}
            revalidatePath={revalidate}
          />
        </div>
      </div>
    </div>
  );
}
