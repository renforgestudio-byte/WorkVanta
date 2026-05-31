import Link from "next/link";
import { ArrowUpRight, Construction, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatNumber } from "@/lib/utils";

export type ModuleCardState = "live" | "setup_required" | "unavailable";

export interface ModuleOverviewItem {
  href: string;
  icon: LucideIcon;
  label: string;
  description: string;
  iconClassName: string;
  iconBgClassName: string;
  recordCount?: number | null;
  recordLabel?: string;
  state?: ModuleCardState;
}

function ModuleStateBadge({
  item,
}: {
  item: Pick<ModuleOverviewItem, "recordCount" | "recordLabel" | "state">;
}) {
  if (item.state === "setup_required") {
    return <Badge tone="amber">Requires setup</Badge>;
  }

  if (item.state === "unavailable" || item.recordCount === null) {
    return <Badge tone="slate">Unavailable</Badge>;
  }

  if (typeof item.recordCount === "number") {
    return (
      <Badge tone={item.recordCount > 0 ? "blue" : "slate"}>
        {formatNumber(item.recordCount)} {item.recordLabel ?? "records"}
      </Badge>
    );
  }

  return null;
}

export function ModuleOverviewGrid({
  items,
  className,
}: {
  items: ModuleOverviewItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        className
      )}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="group card flex min-h-[132px] flex-col justify-between gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-elevated"
          >
            <div className="flex items-start gap-4">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  item.iconBgClassName,
                  item.iconClassName
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-brand-deep">{item.label}</div>
                <p className="mt-1 text-xs leading-5 text-brand-muted">
                  {item.description}
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-muted opacity-0 transition group-hover:opacity-100" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <ModuleStateBadge item={item} />
              {item.state === "setup_required" ? (
                <Construction className="h-4 w-4 shrink-0 text-amber-600" />
              ) : null}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function ModuleQuickLinks({
  items,
  limit = 6,
}: {
  items: ModuleOverviewItem[];
  limit?: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.slice(0, limit).map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="group flex min-h-[52px] items-center gap-2.5 rounded-lg border border-brand-border bg-brand-surface p-3 text-sm font-medium text-brand-deep transition hover:border-brand-blue/30 hover:bg-blue-50/40"
          >
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                item.iconBgClassName,
                item.iconClassName
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.state === "setup_required" ? (
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
