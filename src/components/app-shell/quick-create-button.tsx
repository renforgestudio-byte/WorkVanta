"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Plus,
  Target,
  Users,
  Building2,
  Briefcase,
  ListTodo,
  CalendarClock,
  FileText,
} from "lucide-react";

const ITEMS = [
  { href: "/app/leads?create=lead", label: "Lead", icon: Target },
  { href: "/app/contacts?create=contact", label: "Contact", icon: Users },
  { href: "/app/companies?create=company", label: "Company", icon: Building2 },
  { href: "/app/pipeline?create=deal", label: "Deal", icon: Briefcase },
  { href: "/app/tasks?create=task", label: "Task", icon: ListTodo },
  { href: "/app/meetings?create=meeting", label: "Meeting", icon: CalendarClock },
  { href: "/app/documents?create=document", label: "Document", icon: FileText },
] as const;

export function QuickCreateButton() {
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

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="btn-primary h-10 px-3 text-sm"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Quick Create</span>
        <span className="sm:hidden">New</span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        >
          <ul className="py-1">
            {ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-brand-ink hover:bg-brand-subtle"
                  >
                    <Icon className="h-4 w-4 text-brand-muted" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
