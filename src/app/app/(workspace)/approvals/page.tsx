import { CheckSquare } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listApprovalRequests } from "@/lib/services";
import { decideApproval } from "@/app/actions/approvals";

export const metadata = { title: "Approvals" };

interface ApprovalRow {
  id: string;
  request_type: string;
  subject_entity_type: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_at: string | null;
  created_at: string;
  requester_name: string | null;
}

export default async function ApprovalsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listApprovalRequests(ctx.workspace.id)) as ApprovalRow[];
  const pending = rows.filter((r) => r.status === "pending" || r.status === "in_review");
  const decided = rows.filter((r) => r.status !== "pending" && r.status !== "in_review");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approvals"
        subtitle={`${pending.length} awaiting decision`}
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-brand-deep">Awaiting decision</h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="h-5 w-5" />}
            title="Nothing to approve"
            description="Approval requests from documents, expenses, content, and workflows appear here."
          />
        ) : (
          <ul className="space-y-3">
            {pending.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-brand-deep">{r.title}</span>
                      <Badge
                        tone={
                          r.priority === "urgent"
                            ? "red"
                            : r.priority === "high"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {r.priority}
                      </Badge>
                      <Badge tone="slate">{r.request_type}</Badge>
                    </div>
                    {r.description ? (
                      <p className="mt-1 text-sm text-brand-muted">{r.description}</p>
                    ) : null}
                    <p className="mt-1 text-xs text-brand-muted">
                      Requested by {r.requester_name ?? "—"} ·{" "}
                      {new Date(r.created_at).toLocaleDateString()}
                      {r.due_at ? ` · due ${new Date(r.due_at).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <form action={async (fd) => { "use server"; await decideApproval(fd); }}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-700 hover:bg-red-100"
                      >
                        Reject
                      </button>
                    </form>
                    <form action={async (fd) => { "use server"; await decideApproval(fd); }}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <button type="submit" className="btn-primary h-9 px-3 text-sm">
                        Approve
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {decided.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-brand-deep">Decided</h2>
          <ul className="divide-y divide-brand-border rounded-xl border border-brand-border bg-brand-surface">
            {decided.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="text-brand-ink">{r.title}</span>
                <Badge tone={r.status === "approved" ? "green" : "red"}>{r.status}</Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
