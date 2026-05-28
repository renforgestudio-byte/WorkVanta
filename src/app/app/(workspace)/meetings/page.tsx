import Link from "next/link";
import { CalendarClock, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listMeetings } from "@/lib/services";
import { MeetingDrawer } from "@/components/create/meeting-drawer";

type Meeting = {
  id: string;
  title: string;
  scheduled_at: string;
  duration_minutes: number | null;
  meeting_url: string | null;
  notes: string | null;
};

export default async function MeetingsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listMeetings(ctx.workspace.id)) as Meeting[];

  const now = new Date();
  const upcoming = rows.filter((m) => new Date(m.scheduled_at) >= now).length;
  const past = rows.filter((m) => new Date(m.scheduled_at) < now).length;

  const columns: Column<Meeting>[] = [
    {
      key: "title",
      header: "Meeting",
      cell: (m) => <span className="font-medium text-brand-deep">{m.title}</span>,
    },
    {
      key: "when",
      header: "When",
      cell: (m) => new Date(m.scheduled_at).toLocaleString(),
    },
    {
      key: "duration",
      header: "Duration",
      cell: (m) => `${m.duration_minutes ?? 30} min`,
      align: "right",
    },
    {
      key: "link",
      header: "Link",
      cell: (m) =>
        m.meeting_url ? (
          <a
            href={m.meeting_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-brand-blue"
          >
            Join <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Meetings"
        subtitle="Upcoming and past meetings across your workspace."
        actions={
          <Link
            href="/app/meetings?create=meeting"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Meeting
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <MetricCard label="Total" value={formatNumber(rows.length)} />
        <MetricCard
          label="Upcoming"
          value={formatNumber(upcoming)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Past"
          value={formatNumber(past)}
          iconBg="bg-slate-100 text-slate-700"
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No meetings yet"
            description="Schedule meetings or connect a calendar integration to sync upcoming events."
            action={
              <Link
                href="/app/meetings?create=meeting"
                className="btn-primary"
              >
                Schedule meeting
              </Link>
            }
          />
        }
      />
      <MeetingDrawer />
    </div>
  );
}
