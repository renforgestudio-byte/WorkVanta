"use client";

import { useState } from "react";
import { Download, Check } from "lucide-react";

interface Props {
  /** Base file name (without extension). Defaults to "export". */
  fileName?: string;
}

/**
 * Exports the rows currently visible in the sibling DataTable to a CSV file.
 *
 * Reads the rendered `<table>` inside the nearest `[data-table-root]` ancestor,
 * so it always exports exactly what the user sees (current search / sort / page).
 * Columns whose header is empty (e.g. the row-actions column) are skipped.
 */
export function TableExportButton({ fileName = "export" }: Props) {
  const [done, setDone] = useState(false);

  function exportCsv(e: React.MouseEvent<HTMLButtonElement>) {
    const root = (e.currentTarget.closest("[data-table-root]") ??
      document) as ParentNode;
    const table = root.querySelector("table");
    if (!table) return;

    // Determine which column indexes to include (skip empty headers)
    const headerCells = Array.from(table.querySelectorAll("thead th"));
    const includeIdx: number[] = [];
    const headers: string[] = [];
    headerCells.forEach((th, i) => {
      const text = (th.textContent ?? "").trim();
      if (text.length > 0) {
        includeIdx.push(i);
        headers.push(text);
      }
    });

    const lines: string[] = [headers.map(csvCell).join(",")];
    table.querySelectorAll("tbody tr").forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll("td"));
      const row = includeIdx.map((i) =>
        csvCell((cells[i]?.textContent ?? "").trim().replace(/\s+/g, " "))
      );
      lines.push(row.join(","));
    });

    const csv = lines.join("\n");
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `${fileName}-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={exportCsv}
      title="Export visible rows to CSV"
      aria-label="Export data to CSV"
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-surface px-3 text-xs font-medium text-brand-muted shadow-sm transition-colors hover:border-brand-blue/40 hover:bg-brand-subtle hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
    >
      {done ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Exported
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" />
          Export
        </>
      )}
    </button>
  );
}

function csvCell(value: string): string {
  // Quote if the value contains comma, quote, or newline
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
