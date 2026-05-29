import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listBookings } from "@/lib/services/verticals";
import { createBooking } from "@/app/actions/local-business";

export const metadata = { title: "Bookings" };

interface Row {
  id: string;
  customer_name: string | null;
  service_name: string;
  status: string;
  scheduled_at: string;
  price: number | null;
}

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listBookings(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "customer_name", header: "Customer", cell: (r) => <span className="font-medium text-brand-ink">{r.customer_name ?? "—"}</span> },
    { key: "service_name", header: "Service", cell: (r) => r.service_name },
    { key: "scheduled_at", header: "When", cell: (r) => new Date(r.scheduled_at).toLocaleString() },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "completed" ? "green" : r.status === "cancelled" || r.status === "no_show" ? "red" : "blue"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "price", header: "Price", cell: (r) => (r.price ? formatCurrency(r.price) : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" subtitle="Appointments and service bookings." actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New booking</a>} />
      {rows.length === 0 ? (
        <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title="No bookings yet" description="Take online bookings and manage your calendar." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="New booking" width="md">
        <AdminForm action={async (fd) => { "use server"; await createBooking(fd); }} submitLabel="Create booking">
          <Field name="customer_name" label="Customer name" />
          <Field name="customer_email" label="Customer email" type="email" />
          <Field name="service_name" label="Service" required />
          <Field name="scheduled_at" label="Date & time" type="datetime-local" required />
          <Select name="status" label="Status" options={[{ value: "requested", label: "Requested" }, { value: "confirmed", label: "Confirmed" }, { value: "completed", label: "Completed" }]} defaultValue="requested" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
