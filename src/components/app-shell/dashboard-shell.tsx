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
    <div className="space-y-1">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        meta={meta}
        actions={actions}
      />

      {right ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">{children}</div>
          <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">{right}</aside>
        </div>
      ) : (
        <div className="space-y-5">{children}</div>
      )}
    </div>
  );
}

export default DashboardShell;
