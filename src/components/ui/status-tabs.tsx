"use client";

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
  color?: string;
}

interface StatusTabsProps {
  tabs: TabItem[];
  /** URL param name — defaults to "status" */
  paramName?: string;
  /** Value that means "show all" — defaults to "all" */
  allValue?: string;
  className?: string;
}

/**
 * Horizontal tab-strip that drives URL-based status filtering.
 * Each tab writes a search param and resets the page param.
 */
export function StatusTabs({
  tabs,
  paramName = "status",
  allValue = "all",
  className,
}: StatusTabsProps) {
  const params = useSearchParams();
  const pathname = usePathname();
  const current = params.get(paramName) ?? allValue;

  function buildHref(value: string) {
    const sp = new URLSearchParams(params.toString());
    if (value === allValue) sp.delete(paramName);
    else sp.set(paramName, value);
    sp.delete("page");
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 overflow-x-auto",
        className
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive =
          tab.value === current ||
          (tab.value === allValue && current === allValue);

        return (
          <Link
            key={tab.value}
            href={buildHref(tab.value)}
            scroll={false}
            role="tab"
            aria-selected={isActive}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40",
              isActive
                ? "bg-brand-surface text-brand-deep shadow-sm ring-1 ring-brand-border"
                : "text-brand-muted hover:bg-brand-surface/70 hover:text-brand-deep"
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span
                className={cn(
                  "inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                  isActive
                    ? "bg-brand-blue/10 text-brand-blue"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {tab.count.toLocaleString()}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
