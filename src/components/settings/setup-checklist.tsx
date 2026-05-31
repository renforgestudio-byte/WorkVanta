import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChecklistStatus = "completed" | "in_progress" | "pending";

export interface ChecklistItem {
  title: string;
  description: string;
  status: ChecklistStatus;
}

interface SetupChecklistProps {
  items: ChecklistItem[];
  className?: string;
}

const STATUS_LABEL: Record<ChecklistStatus, string> = {
  completed: "Completed",
  in_progress: "In progress",
  pending: "Pending",
};

const STATUS_TEXT: Record<ChecklistStatus, string> = {
  completed: "text-emerald-600",
  in_progress: "text-amber-600",
  pending: "text-brand-muted",
};

/**
 * Quick-setup checklist with a completion progress bar.
 * Status is computed by the caller from real workspace state.
 */
export function SetupChecklist({ items, className }: SetupChecklistProps) {
  const completed = items.filter((i) => i.status === "completed").length;
  const pct = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Progress */}
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-brand-muted">
            {completed} of {items.length} complete
          </span>
          <span className="font-semibold tabular-nums text-brand-deep">{pct}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-violet transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Items */}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.title} className="flex items-start gap-3">
            <StatusIcon status={item.status} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "truncate text-sm font-medium",
                    item.status === "completed"
                      ? "text-brand-deep"
                      : "text-brand-ink"
                  )}
                >
                  {item.title}
                </span>
                <span
                  className={cn(
                    "shrink-0 text-[11px] font-semibold",
                    STATUS_TEXT[item.status]
                  )}
                >
                  {STATUS_LABEL[item.status]}
                </span>
              </div>
              <p className="truncate text-xs text-brand-muted">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusIcon({ status }: { status: ChecklistStatus }) {
  if (status === "completed") {
    return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />;
  }
  if (status === "in_progress") {
    return <Loader2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />;
  }
  return <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />;
}
