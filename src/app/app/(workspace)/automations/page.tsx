import Link from "next/link";
import { Workflow } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listAutomations } from "@/lib/services";
import { AutomationDrawer } from "@/components/create/automation-drawer";
import { AutomationActions } from "@/components/admin/automation-actions";

type Row = {
  id: string;
  name: string;
  trigger_type: string;
  enabled: boolean;
  last_run_at: string | null;
  created_at: string;
};

export default async function AutomationsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listAutomations(ctx.workspace.id)) as Row[];
  const canManage = ctx.role === "owner" || ctx.role === "admin";

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Automation",
      cell: (r) => <span className="font-medium text-brand-deep">{r.name}</span>,
    },
    {
      key: "trigger",
      header: "Trigger",
      cell: (r) => <Badge tone="violet">{r.trigger_type}</Badge>,
    },
    {
      key: "enabled",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.enabled ? "green" : "slate"}>
          {r.enabled ? "Enabled" : "Disabled"}
        </Badge>
      ),
    },
    {
      key: "last_run",
      header: "Last run",
      cell: (r) =>
        r.last_run_at ? new Date(r.last_run_at).toLocaleString() : "Never",
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <AutomationActions
          ruleId={r.id}
          enabled={r.enabled}
          canManage={canManage}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automations"
        subtitle="Trigger workflows when records change, dates approach, or events fire."
        actions={
          <Link
            href="/app/automations?create=automation"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Automation
          </Link>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<Workflow className="h-5 w-5" />}
            title="No automations yet"
            description="Automate follow-ups, status changes, and notifications without code."
            action={
              <Link
                href="/app/automations?create=automation"
                className="btn-primary"
              >
                Create automation
              </Link>
            }
          />
        }
      />
      <AutomationDrawer />
    </div>
  );
}
