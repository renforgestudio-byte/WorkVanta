import Link from "next/link";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listContacts } from "@/lib/services";
import { ContactDrawer } from "@/components/create/contact-drawer";

type Row = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  source: string | null;
  created_at: string;
  companies: { name: string | null } | { name: string | null }[] | null;
};

export default async function ContactsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listContacts(ctx.workspace.id)) as Row[];
  const withEmail = rows.filter((r) => !!r.email).length;
  const withPhone = rows.filter((r) => !!r.phone).length;

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Contact",
      cell: (c) => {
        const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
        const company = Array.isArray(c.companies) ? c.companies[0] : c.companies;
        return (
          <div>
            <div className="font-medium text-brand-deep">
              {name || c.email || "Unnamed contact"}
            </div>
            {company?.name ? (
              <div className="text-xs text-brand-muted">{company.name}</div>
            ) : null}
          </div>
        );
      },
    },
    { key: "email", header: "Email", cell: (c) => c.email ?? "—" },
    { key: "phone", header: "Phone", cell: (c) => c.phone ?? "—" },
    { key: "title", header: "Title", cell: (c) => c.title ?? "—" },
    { key: "source", header: "Source", cell: (c) => c.source ?? "—" },
    {
      key: "created",
      header: "Added",
      cell: (c) => new Date(c.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts"
        subtitle="People you sell to, work with, or follow up with."
        actions={
          <Link
            href="/app/contacts?create=contact"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Contact
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Total" value={formatNumber(rows.length)} />
        <MetricCard
          label="With email"
          value={formatNumber(withEmail)}
          iconBg="bg-blue-50 text-brand-blue"
        />
        <MetricCard
          label="With phone"
          value={formatNumber(withPhone)}
          iconBg="bg-violet-50 text-brand-violet"
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No contacts yet"
            description="Track every person you interact with — leads, prospects, vendors, partners."
            action={
              <Link
                href="/app/contacts?create=contact"
                className="btn-primary"
              >
                Add contact
              </Link>
            }
          />
        }
      />
      <ContactDrawer />
    </div>
  );
}
