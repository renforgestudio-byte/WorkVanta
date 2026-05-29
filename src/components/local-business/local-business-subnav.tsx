"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Bookings", href: "/app/local-business/bookings" },
  { label: "Reviews", href: "/app/local-business/reviews" },
  { label: "Feedback", href: "/app/local-business/feedback" },
  { label: "Service requests", href: "/app/local-business/service-requests" },
];

export function LocalBusinessSubnav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 overflow-x-auto border-b border-brand-border">
      {TABS.map((t) => {
        const active = pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "relative -mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "border-brand-violet text-brand-deep" : "border-transparent text-brand-muted hover:text-brand-ink"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
