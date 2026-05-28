import { Gift } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listReferrals } from "@/lib/services";
import { upsertReferral } from "@/app/actions/referrals";

export const metadata = { title: "Referrals" };

interface ReferralRow {
  id: string;
  referrer_name: string | null;
  referred_name: string;
  referred_email: string | null;
  status: string;
  reward_status: string;
  reward_amount: number | null;
  created_at: string;
}

export default async function ReferralsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listReferrals(ctx.workspace.id)) as ReferralRow[];

  const columns: Column<ReferralRow>[] = [
    { key: "referred_name", header: "Referred", cell: (r) => <span className="font-medium text-brand-ink">{r.referred_name}</span> },
    { key: "referrer_name", header: "Referred by", cell: (r) => r.referrer_name ?? "—" },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.status === "converted" ? "green" : r.status === "declined" ? "red" : "slate"}>{r.status}</Badge>
      ),
    },
    {
      key: "reward_status",
      header: "Reward",
      cell: (r) => (
        <span>
          <Badge tone={r.reward_status === "paid" ? "green" : "slate"}>{r.reward_status}</Badge>
          {r.reward_amount ? <span className="ml-2 text-xs text-brand-muted">{formatCurrency(r.reward_amount)}</span> : null}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referrals"
        subtitle="Track who referred whom, status, and reward payouts."
        actions={<a href="?new=1" className="btn-primary h-9 px-3 text-sm">New referral</a>}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Gift className="h-5 w-5" />}
          title="No referrals yet"
          description="Log a referral to track its journey from intro to closed reward."
        />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}

      <AdminDrawer match="1" paramName="new" title="New referral" width="md">
        <AdminForm action={upsertReferral} submitLabel="Create referral">
          <Field name="referred_name" label="Referred person" required />
          <Field name="referrer_name" label="Referred by" hint="Who made the introduction." />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field name="referred_email" label="Email" type="email" />
            <Field name="referred_phone" label="Phone" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              name="status"
              label="Status"
              options={[
                { value: "new", label: "New" },
                { value: "contacted", label: "Contacted" },
                { value: "qualified", label: "Qualified" },
                { value: "converted", label: "Converted" },
                { value: "declined", label: "Declined" },
              ]}
              defaultValue="new"
            />
            <Field name="reward_amount" label="Reward amount" type="number" />
          </div>
          <Select
            name="reward_status"
            label="Reward status"
            options={[
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "paid", label: "Paid" },
              { value: "none", label: "No reward" },
            ]}
            defaultValue="pending"
          />
          <TextArea name="notes" label="Notes" />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
