import {
  Activity,
  CheckCircle2,
  FileText,
  GitCommitHorizontal,
  MessageSquare,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ActivityEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  created_at: string;
  actor_name?: string | null;
  metadata?: Record<string, unknown> | null;
}

function iconFor(action: string): ReactNode {
  const a = action.toLowerCase();
  if (a.includes("create") || a.includes("add")) return <Plus className="h-3.5 w-3.5" />;
  if (a.includes("delete") || a.includes("remove")) return <Trash2 className="h-3.5 w-3.5" />;
  if (a.includes("comment")) return <MessageSquare className="h-3.5 w-3.5" />;
  if (a.includes("complete") || a.includes("approve")) return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (a.includes("invite") || a.includes("member")) return <UserPlus className="h-3.5 w-3.5" />;
  if (a.includes("document") || a.includes("file") || a.includes("sop")) return <FileText className="h-3.5 w-3.5" />;
  if (a.includes("stage") || a.includes("status")) return <GitCommitHorizontal className="h-3.5 w-3.5" />;
  return <Activity className="h-3.5 w-3.5" />;
}

function toneFor(action: string): string {
  const a = action.toLowerCase();
  if (a.includes("delete") || a.includes("remove")) return "bg-red-50 text-red-600";
  if (a.includes("complete") || a.includes("approve") || a.includes("publish")) return "bg-emerald-50 text-emerald-600";
  if (a.includes("create") || a.includes("add")) return "bg-blue-50 text-brand-blue";
  return "bg-slate-100 text-brand-muted";
}

/**
 * Reusable vertical activity timeline. Feed it rows from `activity_logs`
 * (or `audit_logs`). Renders an icon, actor, action, entity, and relative
 * time. Used on the dashboard, /activity, and every record detail page.
 */
export function ActivityTimeline({
  entries,
  emptyLabel = "No activity yet.",
  className,
}: {
  entries: ActivityEntry[];
  emptyLabel?: string;
  className?: string;
}) {
  if (entries.length === 0) {
    return (
      <div className={cn("py-8 text-center text-sm text-brand-muted", className)}>
        {emptyLabel}
      </div>
    );
  }
  return (
    <ol className={cn("space-y-0", className)}>
      {entries.map((e, idx) => (
        <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
          {idx !== entries.length - 1 ? (
            <span
              className="absolute left-[14px] top-7 h-full w-px bg-brand-border"
              aria-hidden
            />
          ) : null}
          <span
            className={cn(
              "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
              toneFor(e.action)
            )}
          >
            {iconFor(e.action)}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm text-brand-ink">
              {e.actor_name ? (
                <span className="font-medium text-brand-deep">{e.actor_name}</span>
              ) : (
                <span className="font-medium text-brand-deep">System</span>
              )}{" "}
              <span className="text-brand-muted">
                {humanizeAction(e.action)}
              </span>{" "}
              <span className="text-brand-ink">{e.entity_type.replace(/_/g, " ")}</span>
            </p>
            <time className="text-xs text-brand-muted">
              {new Date(e.created_at).toLocaleString()}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}

function humanizeAction(action: string): string {
  // "lead.create" → "created", "deal.stage_change" → "changed stage on"
  const verb = action.split(".").pop() ?? action;
  const map: Record<string, string> = {
    create: "created",
    update: "updated",
    delete: "deleted",
    publish: "published",
    unpublish: "unpublished",
    complete: "completed",
    approve: "approved",
    reject: "rejected",
    assign: "assigned",
    invite: "invited",
    stage_change: "moved a stage on",
  };
  return map[verb] ?? verb.replace(/_/g, " ");
}
