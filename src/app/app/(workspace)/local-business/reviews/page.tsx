import { Star } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listReviews } from "@/lib/services/verticals";

export const metadata = { title: "Reviews" };

interface Row {
  id: string;
  source: string;
  reviewer_name: string | null;
  rating: number;
  body: string | null;
  status: string;
  responded: boolean;
  reviewed_at: string;
}

export default async function ReviewsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listReviews(ctx.workspace.id)) as Row[];
  const avg = rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : "—";

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" subtitle={`${rows.length} reviews · ${avg} avg rating`} />
      {rows.length === 0 ? (
        <EmptyState icon={<Star className="h-5 w-5" />} title="No reviews yet" description="Collect and respond to customer reviews across channels." />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-brand-deep">{r.reviewer_name ?? "Anonymous"}</span>
                  <Badge tone="slate">{r.source}</Badge>
                  <span className="text-amber-500" aria-label={`${r.rating} stars`}>
                    {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                  </span>
                </div>
                {r.responded ? <Badge tone="green">Responded</Badge> : <Badge tone="amber">Needs reply</Badge>}
              </div>
              {r.body ? <p className="mt-2 text-sm text-brand-ink">{r.body}</p> : null}
              <p className="mt-1 text-xs text-brand-muted">{new Date(r.reviewed_at).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
