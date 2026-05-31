import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SettingsModuleCardProps {
  title: string;
  description: string;
  href: string;
  icon: ReactNode;
  /** Tailwind bg + text classes for the icon tile, e.g. "bg-violet-50 text-violet-600" */
  iconBg: string;
  /** CTA label shown bottom-left (defaults to "Manage"). */
  ctaLabel?: string;
  /** Optional badge shown bottom-right (e.g. "36 users", "Pro Plan"). */
  badge?: ReactNode;
  className?: string;
}

/**
 * Navigation card for the Settings hub modules grid.
 * Entire card is a link; shows an icon tile, title, description, and a
 * footer with a CTA and optional status badge.
 */
export function SettingsModuleCard({
  title,
  description,
  href,
  icon,
  iconBg,
  ctaLabel = "Manage",
  badge,
  className,
}: SettingsModuleCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-h-[176px] flex-col rounded-xl border border-brand-border bg-brand-surface p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-blue/25 hover:shadow-elevated",
        className
      )}
    >
      <span
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-xl shadow-sm",
          iconBg
        )}
      >
        {icon}
      </span>

      <div className="mt-4 flex-1">
        <h3 className="text-[15px] font-semibold text-brand-deep">{title}</h3>
        <p className="mt-1 text-sm leading-5 text-brand-muted">{description}</p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-brand-border/60 pt-3">
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
          {ctaLabel}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
        {badge ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {badge}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
