import { Truck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field } from "@/components/ui/form-field";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listVendors } from "@/lib/services/verticals";
import { createVendor } from "@/app/actions/field-service";

export const metadata = { title: "Vendors" };

interface Row {
  id: string;
  name: string;
  trade: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  rating: number | null;
}

export default async function VendorsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listVendors(ctx.workspace.id)) as Row[];
  const columns: Column<Row>[] = [
    { key: "name", header: "Vendor", cell: (r) => <span className="font-medium text-brand-ink">{r.name}</span> },
    { key: "trade", header: "Trade", cell: (r) => r.trade ?? "—" },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "preferred" ? "green" : r.status === "blocked" ? "red" : "slate"}>{r.status}</Badge> },
    { key: "rating", header: "Rating", cell: (r) => (r.rating ? `${r.rating}/5` : "—") },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Vendors" subtitle="Subcontractors and suppliers." actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">Add vendor</a>} />
      {rows.length === 0 ? (
        <EmptyState icon={<Truck className="h-5 w-5" />} title="No vendors yet" description="Add the subs and suppliers you work with." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
      <AdminDrawer match="1" paramName="new" title="Add vendor" width="md">
        <AdminForm action={async (fd) => { "use server"; await createVendor(fd); }} submitLabel="Add vendor">
          <Field name="name" label="Vendor name" required />
          <Field name="trade" label="Trade" hint="e.g. Electrical, Plumbing, HVAC" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field name="email" label="Email" type="email" />
            <Field name="phone" label="Phone" />
          </div>
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
