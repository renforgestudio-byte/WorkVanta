import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";

interface DashboardShellProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
}

export function DashboardShell({
  eyebrow,
  title,
  subtitle,
  meta,
  actions,
  right,
  children,
}: DashboardShellProps) {
  return (
    <div>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        meta={meta}
        actions={actions}
      />

      {right ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">{children}</div>
          <aside className="space-y-6 lg:col-span-1">{right}</aside>
        </div>
      ) : (
        <div className="space-y-6">{children}</div>
      )}
    </div>
  );
}

export default DashboardShell;
