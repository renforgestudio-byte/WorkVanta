import { Activity } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { EmptyState } from "@/components/ui/empty-state";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listActivity } from "@/lib/services";

export const metadata = { title: "Activity" };

export default async function ActivityPage() {
  const ctx = await requireWorkspaceContext();
  const entries = await listActivity(ctx.workspace.id, 150);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity"
        subtitle={`Everything happening across ${ctx.workspace.name}.`}
      />
      <div className="card p-6">
        {entries.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="No activity yet"
            description="As your team creates records, assigns tasks, and closes deals, it shows up here."
          />
        ) : (
          <ActivityTimeline entries={entries} />
        )}
      </div>
    </div>
  );
}
