"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", label: "Dashboard", href: "/app/tasks" },
  { key: "my", label: "My Tasks", href: "/app/tasks/my" },
  { key: "all", label: "All Tasks", href: "/app/tasks/all" },
  { key: "reports", label: "Team Report", href: "/app/tasks/reports" },
];

export function TasksSubnav() {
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
