"use client";

import { useEffect, useRef, useState } from "react";
import { Columns3 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColumnDef {
  key: string;
  label: string;
  /** Always visible — toggle is disabled. */
  required?: boolean;
}

interface ColumnToggleProps {
  columns: ColumnDef[];
  /** Visible column keys. Pass-through prop; parent owns state. */
  visible: Set<string>;
  onChange: (next: Set<string>) => void;
  className?: string;
}

/**
 * Dropdown to show/hide table columns. Parent owns the visibility state so the
 * setting can be persisted however the page wants (URL, localStorage,
 * workspace preference, etc.).
 */
export function ColumnToggle({
  columns,
  visible,
  onChange,
  className,
}: ColumnToggleProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle(key: string) {
    const next = new Set(visible);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  }

  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="btn-secondary h-9 px-3 text-sm"
      >
        <Columns3 className="h-4 w-4" />
        Columns
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-56 overflow-hidden rounded-lg border border-brand-border bg-brand-surface shadow-elevated">
          <ul className="py-1">
            {columns.map((col) => {
              const checked = visible.has(col.key);
              return (
                <li key={col.key}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-brand-subtle",
                      col.required && "cursor-not-allowed opacity-60"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={col.required}
                      onChange={() => !col.required && toggle(col.key)}
                      className="h-4 w-4"
                    />
                    <span className="text-brand-ink">{col.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
