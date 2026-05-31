import { cn } from "@/lib/utils";
import { AlertTriangle, Lock, Sparkles } from "lucide-react";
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
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-brand-border bg-brand-surface px-6 py-14 text-center",
        className
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-brand-blue ring-1 ring-blue-100">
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
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-amber-900">{title}</h3>
            <span className="pill bg-amber-100 text-amber-800">
              Requires setup
            </span>
          </div>
          <p className="mt-1 text-sm text-amber-900/80">{description}</p>
          {action || cta ? (
            <div className="mt-3">
              {action ?? (
                <span className="text-sm font-medium text-amber-900 underline">
                  {cta}
                </span>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function UpgradeRequiredState({
  title = "Upgrade required",
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-violet-200 bg-violet-50 p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-surface text-brand-violet ring-1 ring-violet-200">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-violet-950">{title}</h3>
            <span className="pill bg-brand-surface text-brand-violet ring-1 ring-violet-200">
              Plan gated
            </span>
          </div>
          <p className="mt-1 text-sm text-violet-950/80">{description}</p>
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function PermissionDeniedBlock({
  title = "Access restricted",
  description = "You don't have permission to view this content. Contact your workspace owner to request access.",
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-brand-border bg-brand-surface px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-brand-muted ring-1 ring-slate-200">
        <Lock className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-brand-deep">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-brand-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
