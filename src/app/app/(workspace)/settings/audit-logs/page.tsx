import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { EmptyState } from "@/components/ui/empty-state";
import { PermissionDeniedState } from "@/components/ui/error-state";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Avatar } from "@/components/ui/avatar";
import { ScrollText } from "lucide-react";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { listWorkspaceAuditLogs } from "@/lib/services";

type AuditRow = {
  id: string;
  action: string;
  resource: string | null;
  actor_name: string | null;
  created_at: string;
};

export const metadata = { title: "Audit logs" };

export default async function AuditLogsSettingsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireWorkspaceContext();
  const canRead = hasPermission(ctx.role, "audit.read");
  const sp = searchParams ? await searchParams : {};

  return (
    <DashboardShell title="Audit Logs" subtitle="Workspace audit trail for compliance and review.">
      <SettingsSubnav />

      {!canRead ? (
        <PermissionDeniedState description="Only owners, admins, and managers can view the workspace audit log." />
      ) : (
        <AuditTable workspaceId={ctx.workspace.id} searchParams={sp} />
      )}
    </DashboardShell>
  );
}

async function AuditTable({
  workspaceId,
  searchParams,
}: {
  workspaceId: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const rows = (await listWorkspaceAuditLogs(workspaceId, 150)) as AuditRow[];

  const columns: Column<AuditRow>[] = [
    {
      key: "action",
      header: "Action",
      sortable: true,
      sortValue: (r) => r.action,
      searchValue: (r) => [r.action, r.resource, r.actor_name].filter(Boolean).join(" "),
      cell: (r) => (
        <span className="font-medium capitalize text-brand-deep">
          {r.action.replace(/[._]/g, " ")}
        </span>
      ),
    },
    {
      key: "resource",
      header: "Resource",
      sortable: true,
      sortValue: (r) => r.resource ?? "",
      cell: (r) =>
        r.resource ? (
          <span className="text-brand-ink">{r.resource}</span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "actor",
      header: "Actor",
      sortable: true,
      sortValue: (r) => r.actor_name ?? "System",
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Avatar name={r.actor_name ?? "System"} size="xs" />
          <span className="text-brand-ink">{r.actor_name ?? "System"}</span>
        </div>
      ),
    },
    {
      key: "created_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.created_at,
      cell: (r) => (
        <span className="text-xs text-brand-muted">{new Date(r.created_at).toLocaleString()}</span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowKey={(r) => r.id}
      searchable
      searchPlaceholder="Search by action, resource, actor…"
      pageSize={50}
      exportable
      searchParams={searchParams}
      entityLabel="events"
      empty={
        <EmptyState
          icon={<ScrollText className="h-5 w-5" />}
          title="No audit events yet"
          description="Critical actions across your workspace are recorded here for compliance."
        />
      }
    />
  );
}
