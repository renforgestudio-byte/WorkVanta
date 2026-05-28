import Link from "next/link";
import { UserSquare2 } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { MetricCard } from "@/components/ui/metric-card";
import { formatCurrency, formatNumber } from "@/lib/utils";

export type ClientRow = {
  id: string;
  name: string;
  status: string | null;
  health: string | null;
  account_value: number | null;
  renewal_date: string | null;
  created_at: string;
  companies: { name: string | null } | { name: string | null }[] | null;
};

interface Props {
  rows: ClientRow[];
  filter: "all" | "active" | "health";
}

export function ClientsView({ rows, filter }: Props) {
  const total = rows.length;
  const totalValue = rows.reduce(
    (s, r) => s + Number(r.account_value ?? 0),
    0
  );
  const renewingSoon = rows.filter(
    (r) =>
      r.renewal_date &&
      new Date(r.renewal_date).getTime() - Date.now() <
        90 * 24 * 60 * 60 * 1000
  ).length;
  const atRisk = rows.filter(
    (r) => r.health === "at_risk" || r.health === "critical"
  ).length;

  const columns: Column<ClientRow>[] = [
    {
      key: "name",
      header: "Client",
      cell: (r) => {
        const c = Array.isArray(r.companies) ? r.companies[0] : r.companies;
        return (
          <div>
            <div className="font-medium text-brand-deep">{r.name}</div>
            {c?.name ? (
              <div className="text-xs text-brand-muted">{c.name}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status ?? "active"} />,
    },
    {
      key: "health",
      header: "Health",
      cell: (r) => <StatusBadge status={r.health ?? "good"} />,
    },
    {
      key: "value",
      header: "Account value",
      align: "right",
      cell: (r) => formatCurrency(Number(r.account_value ?? 0)),
    },
    {
      key: "renewal",
      header: "Renewal",
      cell: (r) =>
        r.renewal_date ? new Date(r.renewal_date).toLocaleDateString() : "—",
    },
  ];

  const description =
    filter === "active"
      ? "Currently active accounts."
      : filter === "health"
        ? "Accounts whose health is not 'good' — focus on retention."
        : "Promote a contact to a client to track health, renewals, and account value.";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total" value={formatNumber(total)} />
        <MetricCard
          label="Account value"
          value={formatCurrency(totalValue)}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Renewing soon"
          value={formatNumber(renewingSoon)}
          iconBg="bg-amber-50 text-amber-700"
        />
        <MetricCard
          label="Health concerns"
          value={formatNumber(atRisk)}
          iconBg="bg-red-50 text-red-700"
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<UserSquare2 className="h-5 w-5" />}
            title="No matching clients"
            description={description}
            action={
              <Link href="/app/clients?create=client" className="btn-primary">
                Add client
              </Link>
            }
          />
        }
      />
    </div>
  );
}
