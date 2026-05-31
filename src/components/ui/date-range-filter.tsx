"use client";

import { useEffect, useRef, useState } from "react";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { Calendar, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "ytd", label: "Year to date", days: 0 },
  { key: "custom", label: "Custom", days: 0 },
] as const;

interface DateRangeFilterProps {
  /** Query-param keys for the from/to dates. Defaults to `from` and `to`. */
  fromParam?: string;
  toParam?: string;
  /** Preset selector param. Defaults to `range`. */
  presetParam?: string;
  className?: string;
}

/**
 * URL-driven date range filter — picks a preset (7d/30d/90d/ytd) or a custom
 * range. Pages read the resolved dates from searchParams server-side.
 *
 * Pattern matches FilterBar / saved-views so URLs are shareable and the
 * filter persists across navigations.
 */
export function DateRangeFilter({
  fromParam = "from",
  toParam = "to",
  presetParam = "range",
  className,
}: DateRangeFilterProps) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  const current = params.get(presetParam) ?? "30d";
  const from = params.get(fromParam) ?? "";
  const to = params.get(toParam) ?? "";
  const label =
    PRESETS.find((p) => p.key === current)?.label ?? "Last 30 days";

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

  function applyPreset(key: string, days: number) {
    const sp = new URLSearchParams(params.toString());
    sp.set(presetParam, key);
    if (key === "custom") {
      sp.delete(fromParam);
      sp.delete(toParam);
    } else if (key === "ytd") {
      const start = new Date(new Date().getFullYear(), 0, 1);
      sp.set(fromParam, start.toISOString().slice(0, 10));
      sp.delete(toParam);
    } else {
      const toDate = new Date();
      const fromDate = new Date(Date.now() - days * 86400000);
      sp.set(fromParam, fromDate.toISOString().slice(0, 10));
      sp.set(toParam, toDate.toISOString().slice(0, 10));
    }
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    if (key !== "custom") setOpen(false);
  }

  function applyCustom(field: typeof fromParam | typeof toParam, value: string) {
    const sp = new URLSearchParams(params.toString());
    sp.set(presetParam, "custom");
    if (value) sp.set(field, value);
    else sp.delete(field);
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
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
        <Calendar className="h-4 w-4" />
        {label}
        <ChevronDown className="h-3 w-3" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 w-64 overflow-hidden rounded-lg border border-brand-border bg-brand-surface shadow-elevated">
          <ul className="py-1">
            {PRESETS.map((p) => (
              <li key={p.key}>
                <button
                  type="button"
                  onClick={() => applyPreset(p.key, p.days)}
                  className={cn(
                    "block w-full px-3 py-2 text-left text-sm hover:bg-brand-subtle",
                    p.key === current
                      ? "font-medium text-brand-violet"
                      : "text-brand-ink"
                  )}
                >
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
          {current === "custom" ? (
            <div className="space-y-2 border-t border-brand-border p-3">
              <label className="block text-xs text-brand-muted">
                From
                <input
                  type="date"
                  value={from}
                  onChange={(e) => applyCustom(fromParam, e.target.value)}
                  className="input mt-1 h-8 text-xs"
                />
              </label>
              <label className="block text-xs text-brand-muted">
                To
                <input
                  type="date"
                  value={to}
                  onChange={(e) => applyCustom(toParam, e.target.value)}
                  className="input mt-1 h-8 text-xs"
                />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
