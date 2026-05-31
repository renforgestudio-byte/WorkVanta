"use client";

import { useEffect, useRef, useState } from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { ChevronDown, Filter } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatusOption {
  value: string;
  label: string;
  /** Optional dot color (Tailwind bg-* or hex). */
  color?: string;
}

interface StatusFilterProps {
  options: StatusOption[];
  /** Query-param key. Defaults to `status`. Supports comma-joined values. */
  paramName?: string;
  /** "single" picks one; "multi" toggles a set. */
  mode?: "single" | "multi";
  /** Label when no value is selected. */
  allLabel?: string;
  className?: string;
}

/**
 * URL-driven status picker. Single mode replaces the param; multi appends.
 * Used wherever a table needs a status facet (leads, deals, tasks,
 * timesheets, messages, integrations, approvals, etc.).
 */
export function StatusFilter({
  options,
  paramName = "status",
  mode = "multi",
  allLabel = "All statuses",
  className,
}: StatusFilterProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  const raw = params.get(paramName) ?? "";
  const selected = new Set(raw.split(",").filter(Boolean));
  const summary =
    selected.size === 0
      ? allLabel
      : selected.size === 1
        ? options.find((o) => o.value === [...selected][0])?.label ?? "1 status"
        : `${selected.size} statuses`;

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

  function apply(next: Set<string>) {
    const sp = new URLSearchParams(params.toString());
    if (next.size === 0) sp.delete(paramName);
    else sp.set(paramName, [...next].join(","));
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  }

  function toggle(value: string) {
    const next = new Set(selected);
    if (mode === "single") {
      next.clear();
      if (!selected.has(value)) next.add(value);
    } else if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }
    apply(next);
    if (mode === "single") setOpen(false);
  }

  function clearAll() {
    apply(new Set());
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
        <Filter className="h-4 w-4" />
        {summary}
        <ChevronDown className="h-3 w-3" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-56 overflow-hidden rounded-lg border border-brand-border bg-brand-surface shadow-elevated">
          <ul className="max-h-72 overflow-y-auto py-1">
            {options.map((o) => {
              const checked = selected.has(o.value);
              return (
                <li key={o.value}>
                  <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-brand-subtle">
                    <input
                      type={mode === "single" ? "radio" : "checkbox"}
                      name={paramName}
                      checked={checked}
                      onChange={() => toggle(o.value)}
                      className="h-4 w-4"
                    />
                    {o.color ? (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: o.color }}
                      />
                    ) : null}
                    <span className="flex-1 text-brand-ink">{o.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {selected.size > 0 ? (
            <div className="border-t border-brand-border px-2 py-1.5">
              <button
                type="button"
                onClick={clearAll}
                className="w-full rounded-md px-2 py-1 text-left text-xs font-medium text-brand-blue hover:bg-brand-subtle"
              >
                Clear filter
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
