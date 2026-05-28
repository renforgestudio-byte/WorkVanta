"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BulkActionsProps {
  selectedCount: number;
  onClear?: () => void;
  children?: ReactNode;
  className?: string;
}

/**
 * Action bar that appears above a table when one or more rows are selected.
 * Pages own the selection state (typically a Set<string> of row ids in client
 * state) and pass the count + handlers in here.
 */
export function BulkActions({
  selectedCount,
  onClear,
  children,
  className,
}: BulkActionsProps) {
  if (selectedCount <= 0) return null;

  return (
    <div
      role="region"
      aria-label={`${selectedCount} selected`}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-blue/20 bg-blue-50/60 px-4 py-2",
        className
      )}
    >
      <span className="text-sm font-medium text-brand-deep">
        {selectedCount.toLocaleString()} selected
      </span>
      <div className="flex items-center gap-2">
        {children}
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-brand-blue hover:underline"
          >
            Clear selection
          </button>
        ) : null}
      </div>
    </div>
  );
}
