"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface Tab {
  key: string;
  label: string;
  count?: number;
}

interface TabBarProps {
  tabs: Tab[];
  paramName?: string;
  activeKey?: string;
  basePath?: string;
}

export function TabBar({
  tabs,
  paramName = "tab",
  activeKey,
  basePath,
}: TabBarProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = activeKey ?? params.get(paramName) ?? tabs[0]?.key;

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-brand-border">
      {tabs.map((tab) => {
        const isActive = tab.key === current;
        const sp = new URLSearchParams(params.toString());
        sp.set(paramName, tab.key);
        const href = `${basePath ?? pathname}?${sp.toString()}`;
        return (
          <Link
            key={tab.key}
            href={href}
            className={cn(
              "relative -mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "border-brand-violet text-brand-deep"
                : "border-transparent text-brand-muted hover:text-brand-ink"
            )}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  isActive
                    ? "bg-violet-100 text-violet-700"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
