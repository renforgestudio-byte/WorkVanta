import { MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCustomerFeedback } from "@/lib/services/verticals";

export const metadata = { title: "Feedback" };

interface Row {
  id: string;
  feedback_type: string;
  score: number | null;
  message: string | null;
  status: string;
  created_at: string;
}

export default async function FeedbackPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCustomerFeedback(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "feedback_type", header: "Type", cell: (r) => <Badge tone={r.feedback_type === "complaint" ? "red" : r.feedback_type === "compliment" ? "green" : "slate"}>{r.feedback_type}</Badge> },
    { key: "message", header: "Message", cell: (r) => <span className="line-clamp-1 text-sm text-brand-ink">{r.message ?? "—"}</span> },
    { key: "score", header: "Score", cell: (r) => (r.score !== null ? r.score : "—") },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "closed" || r.status === "actioned" ? "green" : "amber"}>{r.status}</Badge> },
    { key: "created_at", header: "When", cell: (r) => new Date(r.created_at).toLocaleDateString() },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Customer Feedback" subtitle="NPS, complaints, suggestions, and compliments." />
      {rows.length === 0 ? (
        <EmptyState icon={<MessageCircle className="h-5 w-5" />} title="No feedback yet" description="Capture customer feedback to improve your service." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
