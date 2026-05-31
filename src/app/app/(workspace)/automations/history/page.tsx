import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listAutomationRuns } from "@/lib/services";

export const metadata = { title: "Automation history" };

interface RunRow {
  id: string;
  rule_name: string;
  trigger_type: string | null;
  triggered_at: string | null;
  status: string;
  error: string | null;
}

export default async function AutomationHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listAutomationRuns(ctx.workspace.id)) as RunRow[];

  const columns: Column<RunRow>[] = [
    {
      key: "rule_name",
      header: "Rule",
      sortable: true,
      sortValue: (r) => r.rule_name,
      searchValue: (r) => [r.rule_name, r.trigger_type, r.status].filter(Boolean).join(" "),
      cell: (r) => <span className="font-medium text-brand-deep">{r.rule_name}</span>,
    },
    {
      key: "trigger_type",
      header: "Trigger",
      sortable: true,
      sortValue: (r) => r.trigger_type ?? "",
      cell: (r) =>
        r.trigger_type ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {r.trigger_type}
          </span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Badge
            tone={
              r.status === "succeeded" || r.status === "success"
                ? "green"
                : r.status === "failed" || r.status === "error"
                ? "red"
                : "slate"
            }
          >
            {r.status}
          </Badge>
          {r.error ? <span className="text-xs text-red-600">{r.error}</span> : null}
        </div>
      ),
    },
    {
      key: "triggered_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.triggered_at ?? "",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.triggered_at ? new Date(r.triggered_at).toLocaleString() : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Link
        href="/app/automations"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to automations
      </Link>
      <PageHeader
        title="Automation run history"
        subtitle="Every automation trigger, its outcome, and any errors."
      />

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search by rule, trigger, status…"
        pageSize={50}
        exportable
        searchParams={sp}
        entityLabel="runs"
        empty={
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No runs yet"
            description="Once your automation rules fire, each run is logged here with status and payload."
          />
        }
      />
    </div>
  );
}
