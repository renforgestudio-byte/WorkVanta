import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select, Checkbox } from "@/components/ui/form-field";
import { upsertPricingPlan, deletePricingPlan } from "@/app/actions/admin/content";

export const metadata = { title: "Pricing plans" };

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  monthly_price: number | null;
  annual_price: number | null;
  seat_limit: number | null;
  features_json: string[];
  is_featured: boolean;
  is_enterprise: boolean;
  sort_order: number;
  status: string;
  stripe_product_id: string | null;
  stripe_monthly_price_id: string | null;
  stripe_annual_price_id: string | null;
}

function formatPrice(cents: number | null): string {
  if (cents === null) return "Custom";
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(0)}/mo`;
}

export default async function AdminPricingPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("pricing_plans")
    .select(
      "id, slug, name, tagline, monthly_price, annual_price, seat_limit, features_json, is_featured, is_enterprise, sort_order, status, stripe_product_id, stripe_monthly_price_id, stripe_annual_price_id"
    )
    .order("sort_order");

  const rows = (data ?? []) as PlanRow[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : null;
  const isCreate = sp.new === "1";

  const columns: Column<PlanRow>[] = [
    {
      key: "name",
      header: "Plan",
      cell: (r) => (
        <a href={`?edit=${r.id}`} className="font-medium text-brand-ink hover:text-brand-blue">
          {r.name}
        </a>
      ),
    },
    { key: "monthly", header: "Monthly", cell: (r) => formatPrice(r.monthly_price) },
    {
      key: "annual",
      header: "Annual (per month)",
      cell: (r) => formatPrice(r.annual_price),
    },
    {
      key: "seats",
      header: "Seats",
      cell: (r) => (r.seat_limit === null ? "Unlimited" : r.seat_limit.toString()),
    },
    {
      key: "flags",
      header: "Flags",
      cell: (r) => (
        <span className="flex gap-1">
          {r.is_featured ? <Badge tone="violet">Featured</Badge> : null}
          {r.is_enterprise ? <Badge tone="blue">Enterprise</Badge> : null}
        </span>
      ),
    },
    {
      key: "stripe",
      header: "Stripe linked",
      cell: (r) =>
        r.stripe_product_id ? (
          <Badge tone="green">Linked</Badge>
        ) : (
          <Badge tone="amber">Not linked</Badge>
        ),
    },
    { key: "status", header: "Status", cell: (r) => <CmsStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pricing plans"
        description="Pulled by the public /pricing page and the in-app upgrade flows. Stripe IDs let checkout work end-to-end."
        createHref="?new=1"
        createLabel="New plan"
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No plans yet" description="Seed via migration 0012 or create one." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New pricing plan" width="lg">
        <PricingPlanForm />
      </AdminDrawer>

      {editing ? (
        <AdminDrawer
          paramName="edit"
          match={editing.id}
          title={`Edit · ${editing.name}`}
          width="lg"
        >
          <PricingPlanForm row={editing} />
        </AdminDrawer>
      ) : null}
    </div>
  );
}

function PricingPlanForm({ row }: { row?: PlanRow }) {
  return (
    <div className="space-y-4">
      <AdminForm action={upsertPricingPlan} submitLabel={row ? "Save changes" : "Create plan"}>
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <div className="grid grid-cols-2 gap-3">
          <Field name="slug" label="Slug" required defaultValue={row?.slug ?? ""} />
          <Field name="name" label="Name" required defaultValue={row?.name ?? ""} />
        </div>
        <TextArea name="tagline" label="Tagline" defaultValue={row?.tagline ?? ""} />
        <div className="grid grid-cols-3 gap-3">
          <Field
            name="monthly_price"
            type="number"
            label="Monthly (cents)"
            defaultValue={row?.monthly_price?.toString() ?? ""}
            hint="9900 = $99/mo. Leave blank for Custom."
          />
          <Field
            name="annual_price"
            type="number"
            label="Annual rate (cents/mo)"
            defaultValue={row?.annual_price?.toString() ?? ""}
            hint="Discounted per-month rate billed annually."
          />
          <Field
            name="seat_limit"
            type="number"
            label="Seat limit"
            defaultValue={row?.seat_limit?.toString() ?? ""}
            hint="Blank = unlimited."
          />
        </div>
        <TextArea
          name="features_json"
          label="Feature keys (one per line)"
          defaultValue={(row?.features_json ?? []).join("\n")}
          hint="Maps to pricing_features.key for the comparison table."
        />
        <div className="grid grid-cols-2 gap-3">
          <Checkbox name="is_featured" label="Featured plan" defaultChecked={row?.is_featured} />
          <Checkbox name="is_enterprise" label="Enterprise / custom" defaultChecked={row?.is_enterprise} />
        </div>
        <div className="grid grid-cols-2 gap-3">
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
            hint="prod_..."
          />
          <Field
            name="stripe_monthly_price_id"
            label="Monthly price ID"
            defaultValue={row?.stripe_monthly_price_id ?? ""}
            hint="price_..."
          />
          <Field
            name="stripe_annual_price_id"
            label="Annual price ID"
            defaultValue={row?.stripe_annual_price_id ?? ""}
            hint="price_..."
          />
        </div>
      </AdminForm>
      {row ? (
        <form action={async (fd) => { await deletePricingPlan(fd); }}>
          <input type="hidden" name="id" value={row.id} />
          <button
            type="submit"
            className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Delete plan
          </button>
        </form>
      ) : null}
    </div>
  );
}
