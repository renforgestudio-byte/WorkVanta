import { CalendarClock } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listAppointments } from "@/lib/services/verticals";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Appointments" };

interface Row {
  id: string;
  scheduled_at: string;
  appointment_type: string;
  status: string;
  reason: string | null;
  patient_name: string | null;
  provider_name: string | null;
}

export default async function AppointmentsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listAppointments(ctx.workspace.id)) as unknown as Row[];

  const scheduled = rows.filter((r) => r.status === "scheduled" || r.status === "confirmed").length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const cancelled = rows.filter((r) => r.status === "cancelled" || r.status === "no_show").length;

  const columns: Column<Row>[] = [
    {
      key: "patient_name",
      header: "Patient",
      sortable: true,
      sortValue: (r) => r.patient_name ?? "",
      searchValue: (r) => `${r.patient_name ?? ""} ${r.provider_name ?? ""} ${r.reason ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span>,
    },
    {
      key: "provider_name",
      header: "Provider",
      sortable: true,
      sortValue: (r) => r.provider_name ?? "",
      cell: (r) => r.provider_name ?? "—",
    },
    {
      key: "scheduled_at",
      header: "When",
      sortable: true,
      sortValue: (r) => r.scheduled_at,
      cell: (r) => new Date(r.scheduled_at).toLocaleString(),
    },
    {
      key: "appointment_type",
      header: "Type",
      sortable: true,
      sortValue: (r) => r.appointment_type,
      cell: (r) => <Badge tone="slate">{r.appointment_type}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "blue"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
  ];

  return (
    <DashboardShell
      title="Appointments"
      subtitle="Scheduled patient visits."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Upcoming" value={formatNumber(scheduled)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Completed" value={formatNumber(completed)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Cancelled / No-show" value={formatNumber(cancelled)} icon={<CalendarClock className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by patient, provider, type…"
        pageSize={25}
        scope="healthcare-appointments"
        empty={
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No appointments scheduled"
            description="Book appointments to manage your clinic schedule."
          />
        }
      />
    </DashboardShell>
  );
}
