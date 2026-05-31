import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export interface ActionItemProps {
  title: string;
  detail: string;
  href: string;
  icon: ReactNode;
  /** Tailwind bg + text classes, e.g. "bg-blue-50 text-blue-600" */
  iconBg: string;
}

/**
 * Clickable action row used in "Next Best Actions" panels.
 * Shows an icon, title, detail, and a right-chevron.
 */
export function ActionItem({ title, detail, href, icon, iconBg }: ActionItemProps) {
  return (
    <Link
      href={href}
      className="group -mx-5 flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-subtle/60 first:pt-0 last:pb-0"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-brand-deep">
          {title}
        </span>
        <span className="block truncate text-xs text-brand-muted">{detail}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-brand-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
