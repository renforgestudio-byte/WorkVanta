import Link from "next/link";
import { Building2 } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCompanies } from "@/lib/services";
import { CompanyDrawer } from "@/components/create/company-drawer";

type Row = {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  created_at: string;
};

export default async function CompaniesPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listCompanies(ctx.workspace.id)) as Row[];

  const withWebsite = rows.filter((r) => !!r.website).length;
  const total = rows.length;

  const industryCounts = new Map<string, number>();
  for (const r of rows) {
    const key = r.industry?.trim() || "Unknown";
    industryCounts.set(key, (industryCounts.get(key) ?? 0) + 1);
  }
  const byIndustry = Array.from(industryCounts.entries())
    .map(([industry, count]) => ({ industry, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Company",
      sortable: true,
      sortValue: (r) => r.name,
      searchValue: (r) => [r.name, r.industry, r.city, r.state].filter(Boolean).join(" "),
      cell: (r) => (
        <Link href={`/app/crm/companies/${r.id}`} className="font-medium text-brand-deep hover:text-brand-blue">
          {r.name}
        </Link>
      ),
    },
    { key: "industry", header: "Industry", sortable: true, sortValue: (r) => r.industry ?? "", cell: (r) => r.industry ?? "—" },
    {
      key: "website",
      header: "Website",
      cell: (r) =>
        r.website ? (
          <a className="text-brand-blue hover:underline" href={r.website} target="_blank" rel="noreferrer">
            {r.website.replace(/^https?:\/\//, "")}
          </a>
        ) : (
          "—"
        ),
    },
    {
      key: "location",
      header: "Location",
      sortable: true,
      sortValue: (r) => [r.city, r.state].filter(Boolean).join(", "),
      cell: (r) => [r.city, r.state].filter(Boolean).join(", ") || "—",
    },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    {
      key: "created",
      header: "Added",
      sortable: true,
      sortValue: (r) => r.created_at,
      cell: (r) => new Date(r.created_at).toLocaleDateString(),
    },
  ];

  return (
    <DashboardShell
      title="Companies"
      subtitle="Organizations you sell to or work with."
      actions={
        <Link href="/app/companies?create=company" className="btn-primary h-9 px-4 text-sm">
          New Company
        </Link>
      }
      right={
        total === 0 ? undefined : byIndustry.length > 0 ? (
          <InsightPanel title="By industry">
            {byIndustry.map((s) => (
              <BreakdownRow
                key={s.industry}
                label={s.industry}
                value={formatNumber(s.count)}
                percent={total > 0 ? (s.count / total) * 100 : 0}
              />
            ))}
          </InsightPanel>
        ) : undefined
      }
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <MetricCard label="Total" value={formatNumber(total)} />
        <MetricCard label="With website" value={formatNumber(withWebsite)} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard
          label="Industries"
          value={formatNumber(industryCounts.size)}
          iconBg="bg-violet-50 text-brand-violet"
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search companies…"
        pageSize={25}
        scope="companies"
        empty={
          <EmptyState
            icon={<Building2 className="h-5 w-5" />}
            title="No companies yet"
            description="Track every organization you work with — clients, vendors, partners."
            action={
              <Link href="/app/companies?create=company" className="btn-primary">
                Add company
              </Link>
            }
          />
        }
      />
      <CompanyDrawer />
    </DashboardShell>
  );
}
