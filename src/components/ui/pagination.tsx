"use client";

import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  /** Total record count (used to compute page count). */
  total: number;
  /** Records per page. */
  pageSize: number;
  /** Search-param name for the page number (defaults to "page"). */
  paramName?: string;
  /** Hide the component when there is only one page (defaults to true). */
  hideWhenSinglePage?: boolean;
  className?: string;
}

export function Pagination({
  total,
  pageSize,
  paramName = "page",
  hideWhenSinglePage = true,
  className,
}: PaginationProps) {
  const params = useSearchParams();
  const pathname = usePathname();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rawPage = Number(params.get(paramName) ?? "1");
  const page = Math.min(Math.max(1, Number.isFinite(rawPage) ? rawPage : 1), totalPages);

  if (hideWhenSinglePage && totalPages <= 1) return null;

  function buildHref(target: number): string {
    const sp = new URLSearchParams(params.toString());
    if (target <= 1) sp.delete(paramName);
    else sp.set(paramName, String(target));
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  // Compact page-number list: first, last, current ±1, plus ellipses.
  const visible = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const pageList = Array.from(visible)
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex items-center justify-between gap-3 px-1 pt-3 text-sm",
        className
      )}
    >
      <span className="text-brand-muted">
        {total === 0
          ? "0 records"
          : `Showing ${from}–${to} of ${total.toLocaleString()}`}
      </span>
      <div className="flex items-center gap-1">
        <PageLink
          href={buildHref(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </PageLink>
        {pageList.map((n, idx) => {
          const prev = pageList[idx - 1];
          const gap = prev !== undefined && n - prev > 1;
          return (
            <span key={n} className="flex items-center gap-1">
              {gap ? (
                <span className="px-1 text-brand-muted" aria-hidden="true">
                  …
                </span>
              ) : null}
              <PageLink
                href={buildHref(n)}
                current={n === page}
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
              >
                {n}
              </PageLink>
            </span>
          );
        })}
        <PageLink
          href={buildHref(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </PageLink>
      </div>
    </nav>
  );
}

function PageLink({
  href,
  current,
  disabled,
  children,
  ...rest
}: {
  href: string;
  current?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
} & React.AriaAttributes) {
  const className = cn(
    "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm",
    current
      ? "bg-brand-blue text-white"
      : "border border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-subtle",
    disabled && "pointer-events-none opacity-40"
  );

  if (disabled) {
    return (
      <span className={className} {...rest}>
        {children}
      </span>
    );
  }

  return (
    <Link href={href} className={className} {...rest} scroll={false}>
      {children}
    </Link>
  );
}
