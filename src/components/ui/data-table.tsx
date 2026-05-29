"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useSavedViews } from "@/lib/hooks/useSavedViews";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}

interface SavedView {
  id: string;
  name: string;
  columns: string[];
  config?: Record<string, unknown> | null;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  empty?: ReactNode;
  getRowKey?: (row: T) => string;
  className?: string;
  /** Optional list of column keys to show initially */
  initialVisibleColumns?: string[];
  /** Optional saved views metadata (UI-only) */
  savedViews?: SavedView[];
  /** Optional scope identifier for saved views (e.g. 'clients', 'leads') */
  scope?: string;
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
}: DataTableProps<T>) {
  const colKeys = useMemo(() => columns.map((c) => c.key), [columns]);
  const [visibleCols, setVisibleCols] = useState<string[] | null>(
    initialVisibleColumns ? initialVisibleColumns : null
  );
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const savedHook = useSavedViews(scope ?? columns[0]?.key ?? "default");
  const { views: remoteViews, createView: createSavedView } = savedHook;
  if (rows.length === 0) {
    return (
      <div className={cn("card overflow-hidden", className)}>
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

  const effectiveColumns =
    visibleCols && visibleCols.length > 0
      ? columns.filter((c) => visibleCols.includes(c.key))
      : columns;

  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-2 border-b bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-brand-muted">{rows.length} rows</div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColumnMenu((s) => !s)}
              className="btn-ghost btn-xs btn"
            >
              Columns
            </button>
            {showColumnMenu ? (
              <div className="absolute right-0 z-20 mt-2 w-48 rounded-md border bg-white p-2 shadow">
                {columns.map((c) => {
                  const checked = visibleCols ? visibleCols.includes(c.key) : true;
                  return (
                    <label key={c.key} className="flex items-center gap-2 px-2 py-1 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setVisibleCols((v) => (v ? Array.from(new Set([...v, c.key])) : [c.key]));
                          } else {
                            setVisibleCols((v) => (v ? v.filter((k) => k !== c.key) : []));
                          }
                        }}
                      />
                      <span>{typeof c.header === "string" ? c.header : c.key}</span>
                    </label>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="relative">
            <select
              className="input-xs"
              onChange={(e) => {
                const id = e.target.value;
                const view = (savedViews ?? remoteViews)?.find((v) => v.id === id);
                if (view) setVisibleCols((v) => (view as any)?.config?.visibleColumns ?? (view as any)?.columns ?? colKeys);
              }}
            >
              <option value="">Saved views</option>
              {(savedViews ?? remoteViews)?.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-ghost btn-xs btn"
            onClick={async () => {
              try {
                const name = window.prompt("Name this view");
                if (!name) return;
                const payload = {
                  scope: scope ?? columns[0]?.key ?? "default",
                  name,
                  description: null,
                  config: { visibleColumns: visibleCols ?? colKeys },
                } as const;
                const id = await createSavedView(payload as any);
                // apply immediately and refresh remote list
                setVisibleCols(payload.config.visibleColumns as string[]);
                try {
                  await savedHook.refresh();
                } catch {
                  // ignore — we already applied the view locally
                }
              } catch (e) {
                console.error(e);
                alert(String(e));
              }
            }}
          >
            Save view
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {effectiveColumns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    c.align === "right" && "text-right",
                    c.align === "center" && "text-center",
                    c.className
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={getRowKey ? getRowKey(row) : idx}
                className="transition-colors hover:bg-slate-50/80"
              >
                {effectiveColumns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      c.align === "right" && "text-right",
                      c.align === "center" && "text-center",
                      c.className
                    )}
                  >
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
