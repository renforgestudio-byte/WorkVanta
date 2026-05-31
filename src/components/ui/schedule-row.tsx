import Link from "next/link";
import { Clock, ListTodo, Timer } from "lucide-react";

export interface ScheduleRowItem {
  id: string;
  type: "task" | "meeting";
  title: string;
  subtitle: string;
  date: string;
  href: string;
}

/**
 * A single row in the "Today's Schedule" panel.
 * Shows type icon, title, time, and an optional subtitle.
 */
export function ScheduleRow({ item }: { item: ScheduleRowItem }) {
  const date = new Date(item.date);
  const isTask = item.type === "task";

  return (
    <Link
      href={item.href}
      className="group flex items-center gap-3 py-3 transition-colors first:pt-0 last:pb-0 hover:opacity-80"
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ${
          isTask
            ? "bg-violet-50 ring-violet-200 text-violet-700"
            : "bg-blue-50 ring-blue-200 text-brand-blue"
        }`}
      >
        {isTask ? <ListTodo className="h-4 w-4" /> : <Timer className="h-4 w-4" />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-semibold text-brand-deep">
            {item.title}
          </span>
          <span className="shrink-0 text-xs tabular-nums text-brand-muted">
            {new Intl.DateTimeFormat("en-US", {
              hour: "numeric",
              minute: "2-digit",
            }).format(date)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-brand-muted">
          <Clock className="h-3 w-3" />
          <span>
            {new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
            }).format(date)}
          </span>
          {item.subtitle ? <span>· {item.subtitle}</span> : null}
        </div>
      </div>
    </Link>
  );
}
