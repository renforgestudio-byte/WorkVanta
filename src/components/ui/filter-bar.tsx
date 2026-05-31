"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilterBarProps {
  /** URL params to consider as "active" filters. Used to render the Reset link. */
  filterKeys?: string[];
  /** Params that should NOT be cleared on reset (e.g. tab, sort). */
  preserveKeys?: string[];
  children: ReactNode;
  className?: string;
}

/**
 * Composable container for filters. Children are typically a SearchInput,
 * a few <select>/<button> filter triggers, and optional saved-view chips.
 * Renders a Reset link when any of `filterKeys` is present in the URL.
 */
export function FilterBar({
  filterKeys = ["q", "status", "assignee", "from", "to"],
  preserveKeys = [],
  children,
  className,
}: FilterBarProps) {
  const params = useSearchParams();
  const pathname = usePathname();

  const hasActiveFilters = filterKeys.some(
    (k) => (params.get(k) ?? "").length > 0
  );

  const resetHref = (() => {
    const sp = new URLSearchParams();
    params.forEach((value, key) => {
      if (preserveKeys.includes(key)) sp.set(key, value);
    });
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  })();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border border-brand-border bg-brand-surface p-3",
        className
      )}
    >
      {children}
      {hasActiveFilters ? (
        <Link
          href={resetHref}
          scroll={false}
          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
        >
          <X className="h-3 w-3" />
          Reset filters
        </Link>
      ) : null}
    </div>
  );
}
