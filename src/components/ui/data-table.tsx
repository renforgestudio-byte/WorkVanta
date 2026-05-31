import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { SearchInput } from "./search-input";
import { Pagination } from "./pagination";
import { SortHeader } from "./sort-header";
import { TableExportButton } from "./table-export-button";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  searchValue?: (row: T) => string;
  width?: string;
  /** Hide column at small viewports */
  hideBelow?: "sm" | "md" | "lg";
}

interface SavedView {
  id: string;
  name: string;
  columns?: string[];
  config?: Record<string, unknown> | null;
}

type SearchParamsRecord = Record<string, string | string[] | undefined>;

export interface DataTableProps<T> {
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
  /** Total record count (for pagination). Defaults to rows.length. */
  total?: number;
  /** Status tab strip rendered above the toolbar. */
  statusTabs?: ReactNode;
  /** Show an export / download button in the toolbar. */
  exportable?: boolean;
  /** Optional label appended to the record count. */
  entityLabel?: string;
  /** Optional subtitle shown in toolbar (e.g. "Showing 1–6 of 1,248 contacts") */
  toolbarSubtitle?: string;
  /**
   * Page searchParams. When provided, DataTable becomes "managed": it applies
   * search (?q), sort (?sort + ?dir), and pagination (?page) to `rows`
   * server-side using each column's `searchValue` / `sortValue`. When omitted,
   * the caller is responsible for filtering/sorting/paginating before passing rows.
   */
  searchParams?: SearchParamsRecord;
  /** Search-param name to read for the query in managed mode (default "q"). */
  searchParam?: string;
}

function readParam(params: SearchParamsRecord | undefined, key: string): string {
  if (!params) return "";
  const v = params[key];
  if (!v) return "";
  return Array.isArray(v) ? (v[0] ?? "") : v;
}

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
  total,
  statusTabs,
  exportable,
  entityLabel = "records",
  toolbarSubtitle,
  searchParams,
  searchParam = "q",
}: DataTableProps<T>) {
  const visibleColumns =
    initialVisibleColumns && initialVisibleColumns.length > 0
      ? columns.filter((c) => initialVisibleColumns.includes(c.key))
      : columns;

  // ── Managed mode: apply ?q / ?sort / ?dir / ?page from the URL ──
  const managed = searchParams !== undefined;
  const query = managed ? readParam(searchParams, searchParam).trim() : "";
  const urlSortKey = managed ? readParam(searchParams, "sort") : "";
  const urlSortDir = managed ? readParam(searchParams, "dir") : "";
  const pageNum = managed
    ? Math.max(1, parseInt(readParam(searchParams, "page") || "1", 10) || 1)
    : 1;

  let processed = rows;

  if (managed && query) {
    const lower = query.toLowerCase();
    const searchable_cols = columns.filter((c) => c.searchValue);
    if (searchable_cols.length > 0) {
      processed = processed.filter((row) =>
        searchable_cols.some((c) =>
          (c.searchValue!(row) ?? "").toLowerCase().includes(lower)
        )
      );
    }
  }

  if (managed && urlSortKey && (urlSortDir === "asc" || urlSortDir === "desc")) {
    const sortCol = columns.find((c) => c.key === urlSortKey && c.sortValue);
    if (sortCol) {
      const dir = urlSortDir === "asc" ? 1 : -1;
      processed = [...processed].sort((a, b) => {
        const av = sortCol.sortValue!(a);
        const bv = sortCol.sortValue!(b);
        if (av == null && bv == null) return 0;
        if (av == null) return 1; // nulls last
        if (bv == null) return -1;
        if (typeof av === "number" && typeof bv === "number") {
          return (av - bv) * dir;
        }
        return String(av).localeCompare(String(bv)) * dir;
      });
    }
  }

  // ── Pagination ──
  const totalCount = managed ? processed.length : total ?? rows.length;
  const effectivePageSize = pageSize ?? (managed ? processed.length : rows.length);
  const tableRows = managed
    ? processed.slice((pageNum - 1) * effectivePageSize, pageNum * effectivePageSize)
    : pageSize
    ? rows.slice(0, pageSize)
    : rows;

  const hasToolbar =
    searchable ||
    toolbarActions ||
    savedViews?.length ||
    scope ||
    statusTabs ||
    exportable ||
    toolbarSubtitle;

  const isEmpty = managed ? processed.length === 0 : rows.length === 0;
  const noResultsFromFilter = managed && rows.length > 0 && processed.length === 0;

  if (isEmpty) {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-sm",
          className
        )}
      >
        {hasToolbar ? (
          <DataTableToolbar
            rowCount={0}
            searchable={searchable}
            searchPlaceholder={searchPlaceholder}
            toolbarActions={toolbarActions}
            savedViews={savedViews}
            statusTabs={statusTabs}
            exportable={exportable}
            entityLabel={entityLabel}
            toolbarSubtitle={toolbarSubtitle}
          />
        ) : null}
        <div className="bg-brand-surface">
          {noResultsFromFilter ? (
            <div className="px-6 py-16 text-center text-sm text-brand-muted">
              No {entityLabel} match “{query}”.
            </div>
          ) : (
            empty ?? (
              <div className="px-6 py-16 text-center text-sm text-brand-muted">
                No records yet.
              </div>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      data-table-root
      className={cn(
        "overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-sm",
        className
      )}
    >
      {hasToolbar ? (
        <DataTableToolbar
          rowCount={totalCount}
          visibleCount={tableRows.length}
          searchable={searchable}
          searchPlaceholder={searchPlaceholder}
          toolbarActions={toolbarActions}
          savedViews={savedViews}
          statusTabs={statusTabs}
          exportable={exportable}
          entityLabel={entityLabel}
          toolbarSubtitle={toolbarSubtitle}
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
                    column.width,
                    column.className
                  )}
                >
                  {column.sortable ? (
                    <SortHeader sortKey={column.key}>{column.header}</SortHeader>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row, idx) => (
              <tr
                key={getRowKey ? getRowKey(row) : idx}
                className="group cursor-default transition-colors"
              >
                {visibleColumns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      column.align === "right" && "text-right",
                      column.align === "center" && "text-center",
                      column.width,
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

      {/* Footer: pagination or simple count */}
      {pageSize && totalCount > pageSize ? (
        <div className="border-t border-brand-border bg-brand-surface px-5 py-3">
          <Pagination total={totalCount} pageSize={pageSize} />
        </div>
      ) : (
        <div className="flex items-center justify-between border-t border-brand-border bg-brand-subtle/60 px-5 py-2.5">
          <span className="text-xs text-brand-muted">
            {totalCount.toLocaleString()}{" "}
            {totalCount === 1 ? entityLabel.replace(/s$/, "") : entityLabel}
          </span>
        </div>
      )}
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
  statusTabs,
  exportable,
  entityLabel,
  toolbarSubtitle,
}: {
  rowCount: number;
  visibleCount?: number;
  searchable?: boolean;
  searchPlaceholder: string;
  toolbarActions?: ReactNode;
  savedViews?: SavedView[];
  statusTabs?: ReactNode;
  exportable?: boolean;
  entityLabel?: string;
  toolbarSubtitle?: string;
}) {
  return (
    <div className="border-b border-brand-border bg-brand-surface">
      {/* Status tabs */}
      {statusTabs ? (
        <div className="flex items-center gap-1 border-b border-brand-border/50 bg-brand-subtle/70 px-4 py-2">
          {statusTabs}
        </div>
      ) : null}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        {/* Left — record count or search */}
        {searchable ? (
          <SearchInput
            placeholder={searchPlaceholder}
            className="max-w-[260px] flex-1"
          />
        ) : (
          <div className="flex flex-col">
            <span className="text-sm font-medium text-brand-ink">
              {(visibleCount ?? rowCount).toLocaleString()} {entityLabel}
            </span>
            {toolbarSubtitle ? (
              <span className="text-xs text-brand-muted">{toolbarSubtitle}</span>
            ) : null}
          </div>
        )}

        {/* Right — actions */}
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          {savedViews?.length ? (
            <select
              className="h-9 rounded-lg border border-brand-border bg-brand-surface px-2.5 text-xs text-brand-ink shadow-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
              aria-label="Saved views"
            >
              <option>All views</option>
              {savedViews.map((view) => (
                <option key={view.id}>{view.name}</option>
              ))}
            </select>
          ) : null}

          {toolbarActions}

          {exportable ? (
            <TableExportButton fileName={entityLabel ?? "export"} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Renders a filter trigger button. Drop in as `toolbarActions` in DataTable.
 * Children optionally replace the default "Filters" label.
 */
export function DataTableFiltersButton({
  children,
  active,
}: {
  children?: ReactNode;
  /** Highlight the button when filters are active */
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40",
        active
          ? "border-brand-blue/40 bg-brand-blue/5 text-brand-blue"
          : "border-brand-border bg-brand-surface text-brand-muted hover:border-brand-blue/40 hover:bg-brand-subtle hover:text-brand-ink"
      )}
    >
      <SlidersHorizontal className="h-4 w-4" />
      {children ?? "Filters"}
      {active ? (
        <span className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-blue text-[10px] font-bold text-white">
          ✓
        </span>
      ) : null}
    </button>
  );
}
