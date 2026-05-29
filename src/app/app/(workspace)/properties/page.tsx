import Link from "next/link";
import { Building } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listProperties } from "@/lib/services/verticals";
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
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listProperties(ctx.workspace.id)) as PropertyRow[];

  const columns: Column<PropertyRow>[] = [
    {
      key: "name",
      header: "Property",
      cell: (p) => (
        <Link href={`/app/properties/${p.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {p.name}
        </Link>
      ),
    },
    { key: "property_type", header: "Type", cell: (p) => <Badge tone="slate">{p.property_type.replace(/_/g, " ")}</Badge> },
    {
      key: "status",
      header: "Status",
      cell: (p) => <Badge tone={p.status === "sold" ? "green" : p.status === "listed" ? "blue" : "slate"}>{p.status.replace(/_/g, " ")}</Badge>,
    },
    { key: "city", header: "Location", cell: (p) => [p.city, p.state].filter(Boolean).join(", ") || "—" },
    { key: "beds", header: "Beds/Baths", cell: (p) => `${p.beds ?? "—"} / ${p.baths ?? "—"}` },
    { key: "list_price", header: "List price", cell: (p) => (p.list_price ? formatCurrency(p.list_price) : "—") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties"
        subtitle="Your real estate portfolio."
        actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">Add property</a>}
      />
      <PropertiesSubnav />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Building className="h-5 w-5" />}
          title="No properties yet"
          description="Add your first property to start tracking units, leases, rent, and maintenance."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(p) => p.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="Add property" width="md">
        <form action={createProperty} className="space-y-4">
          <Field name="name" label="Property name" required />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              name="property_type"
              label="Type"
              options={[
                { value: "residential", label: "Residential" },
                { value: "commercial", label: "Commercial" },
                { value: "multi_family", label: "Multi-family" },
                { value: "land", label: "Land" },
                { value: "mixed_use", label: "Mixed use" },
              ]}
              defaultValue="residential"
            />
            <Select
              name="status"
              label="Status"
              options={[
                { value: "active", label: "Active" },
                { value: "listed", label: "Listed" },
                { value: "under_contract", label: "Under contract" },
                { value: "sold", label: "Sold" },
                { value: "off_market", label: "Off market" },
              ]}
              defaultValue="active"
            />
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
    </div>
  );
}
