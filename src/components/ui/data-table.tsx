import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  empty?: ReactNode;
  getRowKey?: (row: T) => string;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  empty,
  getRowKey,
  className,
}: DataTableProps<T>) {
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

  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => (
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
                {columns.map((c) => (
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
