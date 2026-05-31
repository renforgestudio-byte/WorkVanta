"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface RowAction {
  label: string;
  href?: string;
  onSelect?: () => void;
  destructive?: boolean;
  icon?: ReactNode;
  disabled?: boolean;
}

interface RowActionsProps {
  actions: RowAction[];
  align?: "left" | "right";
  triggerLabel?: string;
  className?: string;
}

export function RowActions({
  actions,
  align = "right",
  triggerLabel = "Row actions",
  className,
}: RowActionsProps) {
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

  if (actions.length === 0) return null;

  return (
    <div ref={ref} className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-subtle"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div
          role="menu"
          className={cn(
            "absolute z-30 mt-1 w-44 overflow-hidden rounded-lg border border-brand-border bg-brand-surface shadow-elevated",
            align === "right" ? "right-0 top-full" : "left-0 top-full"
          )}
        >
          <ul className="py-1">
            {actions.map((action, idx) => {
              const className = cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors",
                action.disabled
                  ? "cursor-not-allowed text-brand-muted"
                  : action.destructive
                    ? "text-red-700 hover:bg-red-50"
                    : "text-brand-ink hover:bg-brand-subtle"
              );
              const content = (
                <>
                  {action.icon ? (
                    <span className="text-brand-muted">{action.icon}</span>
                  ) : null}
                  <span>{action.label}</span>
                </>
              );
              return (
                <li key={`${action.label}-${idx}`} role="none">
                  {action.href && !action.disabled ? (
                    <Link
                      href={action.href}
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className={className}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={action.disabled}
                      onClick={() => {
                        action.onSelect?.();
                        setOpen(false);
                      }}
                      className={className}
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
