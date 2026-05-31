import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

export interface RoleCount {
  role: string;
  label: string;
  count: number;
  /** dot color (hex) */
  color: string;
}

interface RoleBreakdownProps {
  roles: RoleCount[];
  total: number;
  className?: string;
}

/**
 * Permissions / role distribution list with a stacked share bar.
 * Driven by real workspace_members data grouped by role.
 */
export function RoleBreakdown({ roles, total, className }: RoleBreakdownProps) {
  const visible = roles.filter((r) => r.count > 0);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Stacked share bar */}
      {total > 0 ? (
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
          {visible.map((r) => (
            <span
              key={r.role}
              className="h-full"
              style={{
                width: `${(r.count / total) * 100}%`,
                backgroundColor: r.color,
              }}
              title={`${r.label}: ${r.count}`}
            />
          ))}
        </div>
      ) : null}

      {/* Rows */}
      <ul className="space-y-2.5">
        {visible.map((r) => (
          <li key={r.role} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: r.color }}
              />
              <span className="truncate text-sm text-brand-ink">{r.label}</span>
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-brand-deep">
              {formatNumber(r.count)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
