"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "my", label: "My Timesheet", href: "/app/timesheets" },
  { key: "team", label: "Team Timesheets", href: "/app/timesheets/team" },
  { key: "approvals", label: "Approvals", href: "/app/timesheets/approvals" },
];

export function TimesheetsSubnav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-brand-border">
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.key}
            href={t.href}
            className={cn(
              "relative -mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-brand-violet text-brand-deep"
                : "border-transparent text-brand-muted hover:text-brand-ink"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
