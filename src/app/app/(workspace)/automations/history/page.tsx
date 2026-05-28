import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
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

export default async function AutomationHistoryPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listAutomationRuns(ctx.workspace.id)) as RunRow[];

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

      {rows.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No runs yet"
          description="Once your automation rules fire, each run is logged here with status and payload."
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-4 py-2 text-left">Rule</th>
                <th className="px-4 py-2 text-left">Trigger</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-medium text-brand-ink">
                    {r.rule_name}
                  </td>
                  <td className="px-4 py-2.5 text-brand-muted">
                    {r.trigger_type ?? "—"}
                  </td>
                  <td className="px-4 py-2.5">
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
                    {r.error ? (
                      <span className="ml-2 text-xs text-red-600">{r.error}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-brand-muted">
                    {r.triggered_at
                      ? new Date(r.triggered_at).toLocaleString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
