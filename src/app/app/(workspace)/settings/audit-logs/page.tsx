import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { EmptyState } from "@/components/ui/empty-state";
import { PermissionDeniedState } from "@/components/ui/error-state";
import { ScrollText } from "lucide-react";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { listWorkspaceAuditLogs } from "@/lib/services";

export const metadata = { title: "Audit logs" };

export default async function AuditLogsSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const canRead = hasPermission(ctx.role, "audit.read");

  return (
    <DashboardShell title="Audit Logs" subtitle="Workspace audit trail for compliance and review.">
      <SettingsSubnav />

      {!canRead ? (
        <PermissionDeniedState description="Only owners, admins, and managers can view the workspace audit log." />
      ) : (
        <AuditTable workspaceId={ctx.workspace.id} />
      )}
    </DashboardShell>
  );
}

async function AuditTable({ workspaceId }: { workspaceId: string }) {
  const rows = await listWorkspaceAuditLogs(workspaceId, 150);
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<ScrollText className="h-5 w-5" />}
        title="No audit events yet"
        description="Critical actions across your workspace are recorded here for compliance."
      />
    );
  }
  return (
    <div className="card overflow-hidden">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
          <tr>
            <th className="px-4 py-2 text-left">Action</th>
            <th className="px-4 py-2 text-left">Resource</th>
            <th className="px-4 py-2 text-left">Actor</th>
            <th className="px-4 py-2 text-left">When</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-border">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-2.5 font-medium text-brand-ink">{r.action}</td>
              <td className="px-4 py-2.5 text-brand-muted">{r.resource ?? "—"}</td>
              <td className="px-4 py-2.5 text-brand-ink">{r.actor_name ?? "System"}</td>
              <td className="px-4 py-2.5 text-xs text-brand-muted">
                {new Date(r.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
