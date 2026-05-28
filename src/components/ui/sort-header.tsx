"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SortHeaderProps {
  /** Column key written to the URL as ?sort=<key>. */
  sortKey: string;
  children: React.ReactNode;
  /** Search-param names (defaults to sort/dir). */
  sortParam?: string;
  dirParam?: string;
  className?: string;
}

/**
 * Use inside DataTable `column.header` to make a column sortable.
 * Clicking cycles asc → desc → off. Keeps other filters/page intact.
 */
export function SortHeader({
  sortKey,
  children,
  sortParam = "sort",
  dirParam = "dir",
  className,
}: SortHeaderProps) {
  const params = useSearchParams();
  const pathname = usePathname();

  const activeKey = params.get(sortParam);
  const activeDir = params.get(dirParam) as "asc" | "desc" | null;
  const isActive = activeKey === sortKey;
  const nextDir: "asc" | "desc" | null = !isActive
    ? "asc"
    : activeDir === "asc"
      ? "desc"
      : null;

  const sp = new URLSearchParams(params.toString());
  if (nextDir === null) {
    sp.delete(sortParam);
    sp.delete(dirParam);
  } else {
    sp.set(sortParam, sortKey);
    sp.set(dirParam, nextDir);
  }
  sp.delete("page");
  const qs = sp.toString();
  const href = qs ? `${pathname}?${qs}` : pathname;

  const Icon = isActive ? (activeDir === "desc" ? ArrowDown : ArrowUp) : ArrowUpDown;

  return (
    <Link
      href={href}
      scroll={false}
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider hover:text-brand-ink",
        isActive ? "text-brand-ink" : "text-brand-muted",
        className
      )}
      aria-label={`Sort by ${sortKey}`}
    >
      <span>{children}</span>
      <Icon className="h-3 w-3" />
    </Link>
  );
}
