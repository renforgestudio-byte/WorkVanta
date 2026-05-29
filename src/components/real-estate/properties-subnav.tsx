"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Properties", href: "/app/properties", exact: true },
  { label: "Units", href: "/app/properties/units" },
  { label: "Tenants", href: "/app/properties/tenants" },
  { label: "Leases", href: "/app/properties/leases" },
  { label: "Rent", href: "/app/properties/rent-collection" },
  { label: "Maintenance", href: "/app/properties/maintenance" },
  { label: "Showings", href: "/app/properties/showings" },
  { label: "Transactions", href: "/app/properties/transactions" },
];

export function PropertiesSubnav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 overflow-x-auto border-b border-brand-border">
      {TABS.map((t) => {
        const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "relative -mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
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
