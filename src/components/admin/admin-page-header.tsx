import Link from "next/link";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  /** Optional URL to link the primary action to (typically opens a drawer). */
  createHref?: string;
  createLabel?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({
  title,
  description,
  createHref,
  createLabel = "New",
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 pb-6 md:flex-row md:items-center md:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-deep md:text-[28px]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm text-brand-muted">{description}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {createHref ? (
          <Link href={createHref} className="btn-primary h-9 px-3 text-sm">
            <Plus className="h-4 w-4" />
            {createLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
