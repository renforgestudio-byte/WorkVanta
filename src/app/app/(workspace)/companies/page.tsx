import Link from "next/link";
import { Building2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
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

export default async function CompaniesPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCompanies(ctx.workspace.id)) as Row[];

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Company",
      cell: (r) => <span className="font-medium text-brand-deep">{r.name}</span>,
    },
    { key: "industry", header: "Industry", cell: (r) => r.industry ?? "—" },
    {
      key: "website",
      header: "Website",
      cell: (r) =>
        r.website ? (
          <a className="text-brand-blue" href={r.website} target="_blank" rel="noreferrer">
            {r.website}
          </a>
        ) : (
          "—"
        ),
    },
    {
      key: "location",
      header: "Location",
      cell: (r) => [r.city, r.state].filter(Boolean).join(", ") || "—",
    },
    { key: "phone", header: "Phone", cell: (r) => r.phone ?? "—" },
    {
      key: "created",
      header: "Added",
      cell: (r) => new Date(r.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Companies"
        subtitle="Organizations you sell to or work with."
        actions={
          <Link href="/app/companies?create=company" className="btn-primary h-9 px-4 text-sm">
            New Company
          </Link>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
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
    </div>
  );
}
