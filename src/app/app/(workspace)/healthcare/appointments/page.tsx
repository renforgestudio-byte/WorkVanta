import { CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listAppointments } from "@/lib/services/verticals";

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

export default async function AppointmentsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listAppointments(ctx.workspace.id)) as unknown as Row[];
  const columns: Column<Row>[] = [
    { key: "patient_name", header: "Patient", cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span> },
    { key: "provider_name", header: "Provider", cell: (r) => r.provider_name ?? "—" },
    { key: "scheduled_at", header: "When", cell: (r) => new Date(r.scheduled_at).toLocaleString() },
    { key: "appointment_type", header: "Type", cell: (r) => <Badge tone="slate">{r.appointment_type}</Badge> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "blue"}>{r.status.replace(/_/g, " ")}</Badge> },
  ];
  return (
    <div className="space-y-2">
      <PageHeader title="Appointments" subtitle="Scheduled patient visits." />
      {rows.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="No appointments scheduled" description="Book appointments to manage your clinic schedule." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
