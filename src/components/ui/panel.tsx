import type { ReactNode } from "react";

interface PanelProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Panel({ title, subtitle, action, children, className }: PanelProps) {
  return (
    <section className={`rounded-xl border border-brand-border bg-white shadow-sm${className ? ` ${className}` : ""}`}>
      <div className="flex min-h-[68px] items-start justify-between gap-3 border-b border-brand-border/60 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold leading-tight text-brand-deep">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs leading-5 text-brand-muted">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0 pt-0.5">{action}</div> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
