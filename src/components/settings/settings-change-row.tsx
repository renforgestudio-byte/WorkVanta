import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";

export interface SettingsChangeRowProps {
  /** Human-readable change title, e.g. "Workspace branding updated". */
  title: string;
  /** Category / area label, e.g. "Security", "Integrations". */
  category: string;
  /** Who made the change (full name or email). */
  actorName: string | null;
  /** ISO timestamp of the change. */
  at: string;
  /** Icon tile content. */
  icon: ReactNode;
  /** Tailwind bg + text classes for the icon tile. */
  iconBg: string;
}

/**
 * One row in the "Recent Setting Changes" list. Driven by audit-log data.
 */
export function SettingsChangeRow({
  title,
  category,
  actorName,
  at,
  icon,
  iconBg,
}: SettingsChangeRowProps) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-semibold text-brand-deep">
            {title}
          </span>
          <span className="shrink-0 text-[11px] tabular-nums text-brand-muted">
            {formatWhen(at)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs text-brand-muted">{category}</span>
          {actorName ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-brand-muted">
              <Avatar name={actorName} size="xs" />
              <span className="max-w-[110px] truncate">{actorName}</span>
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();

  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);

  if (sameDay) return `Today, ${time}`;
  if (isYesterday) return `Yesterday, ${time}`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}
