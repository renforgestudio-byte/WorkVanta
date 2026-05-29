import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  searchValue?: (row: T) => string;
}

interface SavedView {
  id: string;
  name: string;
  columns?: string[];
  config?: Record<string, unknown> | null;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  empty?: ReactNode;
  getRowKey?: (row: T) => string;
  className?: string;
  initialVisibleColumns?: string[];
  savedViews?: SavedView[];
  scope?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  pageSize?: number;
  toolbarActions?: ReactNode;
}

/**
 * Server-safe table for dashboard pages.
 *
 * Most WorkVanta pages define columns with render functions so cells can use
 * links, badges, forms, and server-rendered UI. That means this component must
 * stay a Server Component. Client-side table behavior should live in a separate
 * serializable client component instead of receiving functions across the RSC
 * boundary.
 */
export function DataTable<T>({
  columns,
  rows,
  empty,
  getRowKey,
  className,
  initialVisibleColumns,
  savedViews,
  scope,
  searchable,
  searchPlaceholder = "Search",
  pageSize,
  toolbarActions,
}: DataTableProps<T>) {
  const visibleColumns =
    initialVisibleColumns && initialVisibleColumns.length > 0
      ? columns.filter((column) => initialVisibleColumns.includes(column.key))
      : columns;
  const tableRows = pageSize ? rows.slice(0, pageSize) : rows;
  const hasToolbar =
    searchable || toolbarActions || savedViews?.length || scope || pageSize;

  if (rows.length === 0) {
    return (
      <div className={cn("card overflow-hidden", className)}>
        {hasToolbar ? (
          <DataTableToolbar
            rowCount={rows.length}
            searchable={searchable}
            searchPlaceholder={searchPlaceholder}
            toolbarActions={toolbarActions}
            savedViews={savedViews}
          />
        ) : null}
        <div className="bg-white">
          {empty ?? (
            <div className="px-6 py-10 text-center text-sm text-brand-muted">
              No records yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("card overflow-hidden", className)}>
      {hasToolbar ? (
        <DataTableToolbar
          rowCount={rows.length}
          visibleCount={tableRows.length}
          searchable={searchable}
          searchPlaceholder={searchPlaceholder}
          toolbarActions={toolbarActions}
          savedViews={savedViews}
        />
      ) : null}
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {visibleColumns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    column.align === "right" && "text-right",
                    column.align === "center" && "text-center",
                    column.className
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row, idx) => (
              <tr
                key={getRowKey ? getRowKey(row) : idx}
                className="transition-colors hover:bg-slate-50/80"
              >
                {visibleColumns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      column.align === "right" && "text-right",
                      column.align === "center" && "text-center",
                      column.className
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageSize && rows.length > pageSize ? (
        <div className="flex items-center justify-between border-t border-brand-border bg-white px-4 py-3">
          <span className="text-xs text-brand-muted">
            Showing {tableRows.length} of {rows.length} rows
          </span>
          <span className="text-xs text-brand-muted">
            Use page filters to narrow results
          </span>
        </div>
      ) : null}
    </div>
  );
}

function DataTableToolbar({
  rowCount,
  visibleCount,
  searchable,
  searchPlaceholder,
  toolbarActions,
  savedViews,
}: {
  rowCount: number;
  visibleCount?: number;
  searchable?: boolean;
  searchPlaceholder: string;
  toolbarActions?: ReactNode;
  savedViews?: SavedView[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-brand-border bg-white px-4 py-3">
      {searchable ? (
        <div className="relative min-w-0 flex-1">
          <input
            type="search"
            placeholder={searchPlaceholder}
            className="h-9 w-full max-w-xs rounded-lg border border-brand-border bg-slate-50 px-3 text-sm text-brand-ink placeholder:text-slate-400"
            disabled
            aria-label={searchPlaceholder}
          />
        </div>
      ) : (
        <div className="flex-1 text-sm text-brand-muted">
          {visibleCount ?? rowCount} rows
        </div>
      )}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {savedViews?.length ? (
          <select
            className="h-9 rounded-lg border border-brand-border bg-white px-2 text-xs text-brand-ink"
            disabled
            aria-label="Saved views"
          >
            <option>Views</option>
            {savedViews.map((view) => (
              <option key={view.id}>{view.name}</option>
            ))}
          </select>
        ) : null}
        {toolbarActions}
        <span className="text-xs text-brand-muted">
          {visibleCount && visibleCount !== rowCount
            ? `${visibleCount} / ${rowCount}`
            : `${rowCount}`}
        </span>
      </div>
    </div>
  );
}
