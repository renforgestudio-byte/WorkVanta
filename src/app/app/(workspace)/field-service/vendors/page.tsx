import { Users } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field } from "@/components/ui/form-field";
import { formatNumber } from "@/lib/utils";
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

export default async function VendorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = ((await searchParams) ?? {}) as Record<string, string | string[] | undefined>;
  const ctx = await requireWorkspaceContext();
  const rows = (await listVendors(ctx.workspace.id)) as Row[];

  const preferred = rows.filter((r) => r.status === "preferred").length;
  const active = rows.filter((r) => r.status === "active").length;
  const blocked = rows.filter((r) => r.status === "blocked").length;

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Vendor",
      sortable: true,
      sortValue: (r) => r.name,
      searchValue: (r) => `${r.name} ${r.trade ?? ""} ${r.email ?? ""} ${r.phone ?? ""}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.name}</span>,
    },
    {
      key: "trade",
      header: "Trade",
      sortable: true,
      sortValue: (r) => r.trade ?? "",
      cell: (r) => r.trade ?? "—",
    },
    {
      key: "phone",
      header: "Phone",
      cell: (r) => r.phone ?? "—",
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "preferred" ? "green" : r.status === "blocked" ? "red" : "slate"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      sortValue: (r) => r.rating ?? 0,
      cell: (r) => (r.rating ? `${r.rating}/5` : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Vendors"
      subtitle="Subcontractors and suppliers."
      actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">Add vendor</a>}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Preferred" value={formatNumber(preferred)} icon={<Users className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Active" value={formatNumber(active)} icon={<Users className="h-4 w-4" />} />
        <MetricCard label="Blocked" value={formatNumber(blocked)} icon={<Users className="h-4 w-4" />} iconBg="bg-red-50 text-red-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, trade, phone…"
        pageSize={25}
        scope="field-service-vendors"
        empty={
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No vendors yet"
            description="Add the subs and suppliers you work with."
          />
        }
      />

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
    </DashboardShell>
  );
}
