import { CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listShowings } from "@/lib/services/verticals";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Showings" };

interface Row {
  id: string;
  scheduled_at: string;
  status: string;
  feedback: string | null;
  property_name: string | null;
}

export default async function ShowingsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listShowings(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "property_name", header: "Property", cell: (r) => <span className="font-medium text-brand-ink">{r.property_name ?? "—"}</span> },
    { key: "scheduled_at", header: "When", cell: (r) => new Date(r.scheduled_at).toLocaleString() },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "blue"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "feedback", header: "Feedback", cell: (r) => <span className="line-clamp-1 text-sm text-brand-muted">{r.feedback ?? "—"}</span> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Showings" subtitle="Scheduled property tours and their outcomes." />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="No showings scheduled" description="Schedule a showing from a property to coordinate tours." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
