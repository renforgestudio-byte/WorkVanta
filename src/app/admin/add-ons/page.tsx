import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select, Checkbox } from "@/components/ui/form-field";
import { upsertAiAddon, deleteAiAddon } from "@/app/actions/admin/content";

export const metadata = { title: "AI add-ons" };

interface AddonRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  billing_interval: string;
  included_credits: number | null;
  models_allowed: string[];
  is_enterprise_only: boolean;
  sort_order: number;
  status: string;
  stripe_product_id: string | null;
  stripe_price_id: string | null;
}

export default async function AdminAddonsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("ai_addons")
    .select(
      "id, slug, name, description, price, billing_interval, included_credits, models_allowed, is_enterprise_only, sort_order, status, stripe_product_id, stripe_price_id"
    )
    .order("sort_order");

  const rows = (data ?? []) as AddonRow[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;

  const columns: Column<AddonRow>[] = [
    {
      key: "name",
      header: "Add-on",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.name}
        </a>
      ),
    },
    {
      key: "price",
      header: "Price",
      cell: (r) =>
        r.is_enterprise_only ? "Custom" : `$${(r.price / 100).toFixed(0)}/${r.billing_interval}`,
    },
    {
      key: "credits",
      header: "Credits",
      cell: (r) =>
        r.included_credits === null
          ? "—"
          : r.included_credits.toLocaleString(),
    },
    {
      key: "models",
      header: "Models",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {r.models_allowed.length > 0 ? r.models_allowed.join(", ") : "—"}
        </span>
      ),
    },
    {
      key: "flags",
      header: "Flags",
      cell: (r) =>
        r.is_enterprise_only ? <Badge tone="blue">Enterprise</Badge> : null,
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="AI add-ons"
        description="Paid AI modules billed per workspace. Each maps to a Stripe product."
        createHref="?new=1"
        createLabel="New add-on"
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No add-ons yet" description="Seed via migration 0012 or create one." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New AI add-on" width="lg">
        <AddonForm />
      </AdminDrawer>
      {editing ? (
        <AdminDrawer
          paramName="edit"
          match={editing.id}
          title={`Edit · ${editing.name}`}
          width="lg"
        >
          <AddonForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function AddonForm({ row }: { row?: AddonRow }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertAiAddon} submitLabel={row ? "Save changes" : "Create add-on"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <div className="grid grid-cols-2 gap-3">
          <Field name="slug" label="Slug" required defaultValue={row?.slug ?? ""} />
          <Field name="name" label="Name" required defaultValue={row?.name ?? ""} />
        </div>
        <TextArea name="description" label="Description" defaultValue={row?.description ?? ""} />
        <div className="grid grid-cols-3 gap-3">
          <Field
            name="price"
            type="number"
            label="Price (cents)"
            required
            defaultValue={row?.price?.toString() ?? "0"}
            hint="0 for enterprise-only."
          />
          <Field
            name="billing_interval"
            label="Interval"
            defaultValue={row?.billing_interval ?? "monthly"}
          />
          <Field
            name="included_credits"
            type="number"
            label="Included credits"
            defaultValue={row?.included_credits?.toString() ?? ""}
          />
        </div>
        <TextArea
          name="models_allowed"
          label="Allowed models (one per line)"
          defaultValue={(row?.models_allowed ?? []).join("\n")}
        />
        <div className="grid grid-cols-3 gap-3">
          <Checkbox
            name="is_enterprise_only"
            label="Enterprise-only"
            defaultChecked={row?.is_enterprise_only}
          />
          <Field
            name="sort_order"
            type="number"
            label="Sort order"
            defaultValue={(row?.sort_order ?? 0).toString()}
          />
          <Select
            name="status"
            label="Status"
            options={[
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "archived", label: "Archived" },
            ]}
            defaultValue={row?.status ?? "draft"}
          />
        </div>
        <div className="rounded-xl border border-brand-border bg-slate-50 p-3 space-y-3">
          <div className="text-xs font-semibold text-brand-muted">Stripe linking</div>
          <Field
            name="stripe_product_id"
            label="Stripe product ID"
            defaultValue={row?.stripe_product_id ?? ""}
          />
          <Field
            name="stripe_price_id"
            label="Stripe price ID"
            defaultValue={row?.stripe_price_id ?? ""}
          />
        </div>
      </AdminForm>
      {row ? (
        <form action={async (fd) => { await deleteAiAddon(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete add-on
          </button>
        </form>
      ) : null}
    </div>
  );
}
