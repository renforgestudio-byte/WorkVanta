import Link from "next/link";
import { Building } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listProperties, listUnits } from "@/lib/services/verticals";
import { createProperty } from "@/app/actions/real-estate";
import { PropertiesSubnav } from "@/components/real-estate/properties-subnav";

export const metadata = { title: "Properties" };

interface PropertyRow {
  id: string;
  name: string;
  property_type: string;
  status: string;
  city: string | null;
  state: string | null;
  beds: number | null;
  baths: number | null;
  list_price: number | null;
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = ((await searchParams) ?? {}) as Record<string, string | string[] | undefined>;
  const ctx = await requireWorkspaceContext();
  const [rows, units] = await Promise.all([
    listProperties(ctx.workspace.id) as Promise<PropertyRow[]>,
    listUnits(ctx.workspace.id),
  ]);

  const active = rows.filter((p) => p.status === "active").length;
  const listed = rows.filter((p) => p.status === "listed").length;
  const totalValue = rows.reduce((s, p) => s + Number(p.list_price ?? 0), 0);
  const occupiedUnits = (units as any[]).filter((u) => u.status === "occupied").length;
  const vacantUnits = (units as any[]).filter((u) => u.status === "vacant").length;

  const statusBreakdown = [
    { label: "Active", key: "active", color: "#2563EB" },
    { label: "Listed", key: "listed", color: "#16C7D9" },
    { label: "Under contract", key: "under_contract", color: "#7C3AED" },
    { label: "Sold", key: "sold", color: "#16A34A" },
    { label: "Off market", key: "off_market", color: "#94A3B8" },
  ].map((s) => ({ ...s, count: rows.filter((p) => p.status === s.key).length })).filter((s) => s.count > 0);

  const columns: Column<PropertyRow>[] = [
    {
      key: "name",
      header: "Property",
      sortable: true,
      sortValue: (p) => p.name,
      searchValue: (p) => `${p.name} ${p.city ?? ""} ${p.state ?? ""} ${p.property_type}`,
      cell: (p) => (
        <Link href={`/app/properties/${p.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {p.name}
        </Link>
      ),
    },
    {
      key: "property_type",
      header: "Type",
      sortable: true,
      sortValue: (p) => p.property_type,
      cell: (p) => <Badge tone="slate">{p.property_type.replace(/_/g, " ")}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (p) => p.status,
      cell: (p) => (
        <Badge tone={p.status === "sold" ? "green" : p.status === "listed" ? "blue" : "slate"}>
          {p.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "city",
      header: "Location",
      sortable: true,
      sortValue: (p) => `${p.city ?? ""} ${p.state ?? ""}`,
      cell: (p) => [p.city, p.state].filter(Boolean).join(", ") || "—",
    },
    {
      key: "beds",
      header: "Beds/Baths",
      cell: (p) => `${p.beds ?? "—"} / ${p.baths ?? "—"}`,
    },
    {
      key: "list_price",
      header: "List price",
      sortable: true,
      sortValue: (p) => Number(p.list_price ?? 0),
      align: "right",
      cell: (p) => (p.list_price ? formatCurrency(p.list_price) : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Properties"
      subtitle="Your real estate portfolio."
      actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">Add property</a>}
      right={
        rows.length > 0 ? (
          <div className="space-y-6">
            <InsightPanel title="By status">
              {statusBreakdown.map((s) => (
                <BreakdownRow
                  key={s.key}
                  label={s.label}
                  value={formatNumber(s.count)}
                  swatch={s.color}
                  percent={(s.count / rows.length) * 100}
                />
              ))}
            </InsightPanel>
            <InsightPanel title="Units">
              <BreakdownRow label="Occupied" value={formatNumber(occupiedUnits)} swatch="#16A34A" percent={units.length > 0 ? (occupiedUnits / units.length) * 100 : 0} />
              <BreakdownRow label="Vacant" value={formatNumber(vacantUnits)} swatch="#F59E0B" percent={units.length > 0 ? (vacantUnits / units.length) * 100 : 0} />
            </InsightPanel>
          </div>
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Properties" value={formatNumber(rows.length)} icon={<Building className="h-4 w-4" />} />
        <MetricCard label="Active" value={formatNumber(active)} icon={<Building className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Listed" value={formatNumber(listed)} icon={<Building className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Portfolio Value" value={formatCurrency(totalValue)} icon={<Building className="h-4 w-4" />} iconBg="bg-violet-50 text-brand-violet" />
      </div>

      <PropertiesSubnav />

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(p) => p.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by name, location, type…"
        pageSize={25}
        scope="properties"
        empty={
          <EmptyState
            icon={<Building className="h-5 w-5" />}
            title="No properties yet"
            description="Add your first property to start tracking units, leases, rent, and maintenance."
          />
        }
      />

      <AdminDrawer match="1" paramName="new" title="Add property" width="md">
        <form action={createProperty} className="space-y-4">
          <Field name="name" label="Property name" required />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select name="property_type" label="Type" options={[
              { value: "residential", label: "Residential" },
              { value: "commercial", label: "Commercial" },
              { value: "multi_family", label: "Multi-family" },
              { value: "land", label: "Land" },
              { value: "mixed_use", label: "Mixed use" },
            ]} defaultValue="residential" />
            <Select name="status" label="Status" options={[
              { value: "active", label: "Active" },
              { value: "listed", label: "Listed" },
              { value: "under_contract", label: "Under contract" },
              { value: "sold", label: "Sold" },
              { value: "off_market", label: "Off market" },
            ]} defaultValue="active" />
          </div>
          <Field name="address" label="Address" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field name="city" label="City" />
            <Field name="state" label="State" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field name="beds" label="Beds" type="number" />
            <Field name="baths" label="Baths" type="number" />
            <Field name="square_feet" label="Sq ft" type="number" />
          </div>
          <Field name="list_price" label="List price" type="number" />
          <div className="flex justify-end border-t border-brand-border pt-4">
            <SubmitButton pendingLabel="Adding…">Add property</SubmitButton>
          </div>
        </form>
      </AdminDrawer>
    </DashboardShell>
  );
}
