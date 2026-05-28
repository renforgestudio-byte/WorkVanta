import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-brand-border bg-white px-6 py-14 text-center",
        className
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-brand-deep">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-brand-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SetupRequiredState({
  title,
  description,
  cta,
  action,
}: {
  title: string;
  description: string;
  cta?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          !
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-amber-900">{title}</h3>
            <span className="pill bg-amber-100 text-amber-800">
              Requires setup
            </span>
          </div>
          <p className="mt-1 text-sm text-amber-900/80">{description}</p>
          {action || cta ? (
            <div className="mt-3">{action ?? <span className="text-sm font-medium text-amber-900 underline">{cta}</span>}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
