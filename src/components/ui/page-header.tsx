import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  meta,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 pb-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 space-y-2">
        {eyebrow ? (
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-blue">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="max-w-4xl text-2xl font-semibold tracking-tight text-brand-deep md:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="max-w-3xl text-sm leading-6 text-brand-muted">
            {subtitle}
          </p>
        ) : null}
        {meta ? <div className="flex flex-wrap gap-2">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
