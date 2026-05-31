import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-grid";
import { InsightPanel } from "@/components/ui/insight-panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCalendarEvents } from "@/lib/services";
import { EventDrawer } from "@/components/create/event-drawer";

type Ev = {
  id: string;
  title: string;
  event_type: string;
  start_at: string;
  end_at: string;
  all_day: boolean;
  location: string | null;
};

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const sp = await searchParams;
  const anchor = parseAnchor(sp.month);
  const events = (await listCalendarEvents(ctx.workspace.id, anchor)) as Ev[];

  const counts = {
    total: events.length,
    meetings: events.filter((e) => e.event_type === "meeting").length,
    calls: events.filter((e) => e.event_type === "call").length,
    tasks: events.filter((e) => e.event_type === "task").length,
    overdue: events.filter(
      (e) => e.event_type === "task" && new Date(e.start_at) < new Date()
    ).length,
  };

  const monthGrid = buildMonthGrid(anchor, events);
  const monthLabel = anchor.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
  const prev = monthQuery(anchor, -1);
  const next = monthQuery(anchor, +1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        subtitle="Manage your schedule and never miss an important event."
        actions={
          <Link
            href="/app/calendar?create=event"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Event
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Total Events" value={formatNumber(counts.total)} />
        <MetricCard label="Meetings" value={formatNumber(counts.meetings)} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Calls" value={formatNumber(counts.calls)} iconBg="bg-violet-50 text-brand-violet" />
        <MetricCard label="Tasks Due" value={formatNumber(counts.tasks)} iconBg="bg-cyan-50 text-brand-cyan" />
        <MetricCard label="Overdue" value={formatNumber(counts.overdue)} iconBg="bg-red-50 text-red-700" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-brand-border px-5 py-3">
            <div className="flex items-center gap-2">
              <Link
                href={`?month=${prev}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border hover:bg-brand-subtle"
              >
                <ChevronLeft className="h-4 w-4" />
              </Link>
              <div className="font-semibold text-brand-deep">{monthLabel}</div>
              <Link
                href={`?month=${next}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border hover:bg-brand-subtle"
              >
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <Link
              href="/app/calendar"
              className="text-xs font-medium text-brand-blue"
            >
              Today
            </Link>
          </div>
          <div className="grid grid-cols-7 border-b border-brand-border bg-brand-subtle text-xs font-medium uppercase tracking-wide text-brand-muted">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="px-2 py-2 text-center">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid.map((cell, i) => (
              <div
                key={i}
                className={`min-h-[100px] border-b border-r border-brand-border p-1.5 ${
                  cell.isOtherMonth ? "bg-brand-subtle/40" : "bg-brand-surface"
                }`}
              >
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    cell.isToday
                      ? "bg-brand-violet text-white"
                      : cell.isOtherMonth
                        ? "text-slate-400"
                        : "text-brand-ink"
                  }`}
                >
                  {cell.date.getDate()}
                </div>
                <div className="mt-1 space-y-1">
                  {cell.events.slice(0, 2).map((e) => (
                    <div
                      key={e.id}
                      className="truncate rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700"
                    >
                      {e.title}
                    </div>
                  ))}
                  {cell.events.length > 2 ? (
                    <div className="text-[10px] text-brand-muted">
                      +{cell.events.length - 2} more
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <InsightPanel title="Upcoming events">
            {events.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No events this month"
                description="Schedule meetings, calls, or task due dates to populate the calendar."
              />
            ) : (
              <ul className="space-y-3 text-sm">
                {events.slice(0, 6).map((e) => (
                  <li key={e.id} className="flex items-start gap-3">
                    <div className="mt-0.5 h-2.5 w-2.5 rounded-full bg-brand-blue" />
                    <div className="flex-1">
                      <div className="font-medium text-brand-deep">
                        {e.title}
                      </div>
                      <div className="text-xs text-brand-muted">
                        {new Date(e.start_at).toLocaleString()}
                      </div>
                    </div>
                    <Badge tone="blue">{e.event_type}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </InsightPanel>
          <InsightPanel title="Legend">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Meeting
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Call
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Task
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                Overdue
              </div>
            </div>
          </InsightPanel>
        </div>
      </div>
      <EventDrawer />
    </div>
  );
}

function parseAnchor(token?: string) {
  if (token && /^\d{4}-\d{2}$/.test(token)) {
    const [y, m] = token.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
}

function monthQuery(d: Date, delta: number) {
  const r = new Date(Date.UTC(d.getFullYear(), d.getMonth() + delta, 1));
  return `${r.getFullYear()}-${String(r.getMonth() + 1).padStart(2, "0")}`;
}

interface Cell {
  date: Date;
  isOtherMonth: boolean;
  isToday: boolean;
  events: Ev[];
}

function buildMonthGrid(anchor: Date, events: Ev[]): Cell[] {
  const firstOfMonth = new Date(
    Date.UTC(anchor.getFullYear(), anchor.getMonth(), 1)
  );
  const startDow = firstOfMonth.getUTCDay();
  const gridStart = new Date(firstOfMonth);
  gridStart.setUTCDate(firstOfMonth.getUTCDate() - startDow);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const cells: Cell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setUTCDate(gridStart.getUTCDate() + i);
    const sameMonth = d.getUTCMonth() === anchor.getUTCMonth();
    cells.push({
      date: d,
      isOtherMonth: !sameMonth,
      isToday: d.getTime() === today.getTime(),
      events: events.filter((e) => sameDay(new Date(e.start_at), d)),
    });
  }
  return cells;
}

function sameDay(a: Date, b: Date) {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}
