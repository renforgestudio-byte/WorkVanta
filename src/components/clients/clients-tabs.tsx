"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "all", label: "All Clients", href: "/app/clients/all" },
  { key: "active", label: "Active", href: "/app/clients/active" },
  { key: "health", label: "Health", href: "/app/clients/health" },
];

export function ClientsTabs() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-brand-border">
      {TABS.map((t) => {
        const active = pathname === t.href || (t.key === "all" && pathname === "/app/clients");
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
