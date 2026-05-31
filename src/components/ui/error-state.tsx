import type { ReactNode } from "react";
import { AlertTriangle, Lock, PlugZap, FileQuestion } from "lucide-react";
import { cn } from "@/lib/utils";

interface BaseErrorProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

function ErrorShell({
  icon,
  tone,
  title,
  description,
  action,
  className,
}: BaseErrorProps & { icon: ReactNode; tone: "red" | "amber" | "slate" | "blue" }) {
  const tones = {
    red: "border-red-200 bg-red-50 text-red-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    slate: "border-brand-border bg-brand-subtle text-slate-900",
    blue: "border-blue-200 bg-blue-50 text-blue-900",
  } as const;
  const iconTones = {
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    slate: "bg-slate-100 text-slate-700",
    blue: "bg-blue-100 text-blue-700",
  } as const;

  return (
    <div className={cn("rounded-lg border p-5", tones[tone], className)}>
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg",
            iconTones[tone]
          )}
        >
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold">{title}</h3>
          {description ? (
            <p className="mt-1 text-sm opacity-80">{description}</p>
          ) : null}
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  action,
  className,
}: Partial<BaseErrorProps>) {
  return (
    <ErrorShell
      icon={<AlertTriangle className="h-4 w-4" />}
      tone="red"
      title={title}
      description={
        description ??
        "We hit an error loading this data. Please try again. If the problem continues, contact your workspace admin."
      }
      action={action}
      className={className}
    />
  );
}

export function PermissionDeniedState({
  title = "Permission required",
  description = "Your role does not include access to this view. Ask a workspace admin to update your permissions.",
  action,
  className,
}: Partial<BaseErrorProps>) {
  return (
    <ErrorShell
      icon={<Lock className="h-4 w-4" />}
      tone="amber"
      title={title}
      description={description}
      action={action}
      className={className}
    />
  );
}

export function IntegrationDisconnectedState({
  provider,
  description,
  action,
  className,
}: {
  provider: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <ErrorShell
      icon={<PlugZap className="h-4 w-4" />}
      tone="amber"
      title={`${provider} is not connected`}
      description={
        description ??
        `Connect your ${provider} account in Integrations to start syncing data into this workspace.`
      }
      action={action}
      className={className}
    />
  );
}

export function DataUnavailableState({
  title = "Data unavailable",
  description = "We can show this page once the required external setup is complete.",
  action,
  className,
}: Partial<BaseErrorProps>) {
  return (
    <ErrorShell
      icon={<FileQuestion className="h-4 w-4" />}
      tone="slate"
      title={title}
      description={description}
      action={action}
      className={className}
    />
  );
}
