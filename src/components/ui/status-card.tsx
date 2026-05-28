import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatusRow {
  label: string;
  value: ReactNode;
  helper?: string;
}

interface StatusCardProps {
  title: string;
  description?: string;
  rows: StatusRow[];
  footer?: ReactNode;
  className?: string;
}

export function StatusCard({
  title,
  description,
  rows,
  footer,
  className,
}: StatusCardProps) {
  return (
    <div className={cn("card p-5", className)}>
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-brand-deep">{title}</h3>
        {description ? (
          <p className="text-xs text-brand-muted">{description}</p>
        ) : null}
      </div>
      <dl className="divide-y divide-brand-border">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-2.5 text-sm"
          >
            <dt>
              <div className="font-medium text-brand-ink">{row.label}</div>
              {row.helper ? (
                <div className="text-xs text-brand-muted">{row.helper}</div>
              ) : null}
            </dt>
            <dd className="text-right text-brand-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      {footer ? <div className="mt-3 pt-3 border-t border-brand-border">{footer}</div> : null}
    </div>
  );
}
