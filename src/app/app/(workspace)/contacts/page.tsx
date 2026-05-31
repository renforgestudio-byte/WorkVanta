import Link from "next/link";
import { Users, Mail, Phone, Edit, Eye, Trash2, Star } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusFilter } from "@/components/ui/status-filter";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricGrid } from "@/components/ui/metric-grid";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { Avatar } from "@/components/ui/avatar";
import { RowActions } from "@/components/ui/row-actions";
import { StatusTabs } from "@/components/ui/status-tabs";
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
  last_contacted_at?: string | null;
  stage?: string | null;
  starred?: boolean;
  companies: { name: string | null } | { name: string | null }[] | null;
};

/** Colour a relative-time label */
function RelativeDate({ iso }: { iso: string | null | undefined }) {
  if (!iso) return <span className="text-brand-muted text-xs">—</span>;
  const diff = Date.now() - new Date(iso).getTime();
  const d = 24 * 60 * 60 * 1000;
  const label =
    diff < d ? "Today" : diff < 7 * d ? `${Math.round(diff / d)}d ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return <span className="text-xs text-brand-muted">{label}</span>;
}

/** Stage pill */
function StagePill({ stage }: { stage: string | null | undefined }) {
  if (!stage) return <span className="text-brand-muted text-xs">—</span>;
  const map: Record<string, string> = {
    new: "bg-slate-100 text-slate-600",
    qualified: "bg-violet-50 text-violet-700",
    proposal: "bg-blue-50 text-blue-700",
    negotiation: "bg-amber-50 text-amber-700",
    active: "bg-emerald-50 text-emerald-700",
    client: "bg-emerald-50 text-emerald-700",
    lost: "bg-red-50 text-red-700",
    "past client": "bg-slate-100 text-slate-600",
    partner: "bg-indigo-50 text-indigo-700",
  };
  const cls = map[stage.toLowerCase()] ?? "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {stage}
    </span>
  );
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireWorkspaceContext();
  const rows = (await listContacts(ctx.workspace.id)) as Row[];
  const sp = searchParams ? await searchParams : {};
  const activeTab = typeof sp?.tab === "string" ? sp.tab : "all";

  const total = rows.length;
  const withEmail = rows.filter((r) => !!r.email).length;
  const withPhone = rows.filter((r) => !!r.phone).length;
  const starred = rows.filter((r) => r.starred).length;

  const sourceCounts = new Map<string, number>();
  for (const r of rows) {
    const key = r.source?.trim() || "Unknown";
    sourceCounts.set(key, (sourceCounts.get(key) ?? 0) + 1);
  }
  const topSources = Array.from(sourceCounts.entries())
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const tabDefs = [
    { value: "all", label: "All Contacts", count: total },
    { value: "starred", label: "Starred", count: starred },
  ];

  // Secondary "source" facet (functional, URL-driven via StatusFilter)
  const sourceParam = typeof sp?.source === "string" ? sp.source : "";
  const selectedSources = new Set(sourceParam.split(",").filter(Boolean));
  const sourceOptions = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([source]) => ({ value: source, label: source }));

  const filtered = rows.filter((r) => {
    if (activeTab === "starred" && !r.starred) return false;
    if (selectedSources.size > 0) {
      const src = r.source?.trim() || "Unknown";
      if (!selectedSources.has(src)) return false;
    }
    return true;
  });

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Contact",
      sortable: true,
      sortValue: (c) => [c.first_name, c.last_name].filter(Boolean).join(" "),
      searchValue: (c) =>
        [c.first_name, c.last_name, c.email, c.phone, c.title].filter(Boolean).join(" "),
      cell: (c) => {
        const name =
          [c.first_name, c.last_name].filter(Boolean).join(" ") ||
          c.email ||
          "Unnamed contact";
        const company = Array.isArray(c.companies) ? c.companies[0] : c.companies;
        return (
          <Link
            href={`/app/contacts/${c.id}`}
            className="group flex items-center gap-3 hover:opacity-80"
          >
            <Avatar name={name} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-semibold text-brand-deep group-hover:text-brand-blue">
                  {name}
                </span>
                {c.starred ? (
                  <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                ) : null}
              </div>
              {company?.name ? (
                <div className="truncate text-xs text-brand-muted">{company.name}</div>
              ) : null}
            </div>
          </Link>
        );
      },
    },
    {
      key: "company",
      header: "Company",
      sortable: true,
      sortValue: (c) => {
        const co = Array.isArray(c.companies) ? c.companies[0] : c.companies;
        return co?.name ?? "";
      },
      cell: (c) => {
        const co = Array.isArray(c.companies) ? c.companies[0] : c.companies;
        return co?.name ? (
          <span className="text-sm text-brand-ink">{co.name}</span>
        ) : (
          <span className="text-brand-muted">—</span>
        );
      },
    },
    {
      key: "title",
      header: "Role",
      sortable: true,
      sortValue: (c) => c.title ?? "",
      cell: (c) =>
        c.title ? (
          <span className="text-sm text-brand-ink">{c.title}</span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "stage",
      header: "Stage",
      sortable: true,
      sortValue: (c) => c.stage ?? "",
      cell: (c) => <StagePill stage={c.stage} />,
    },
    {
      key: "email",
      header: "Email",
      sortable: true,
      sortValue: (c) => c.email ?? "",
      cell: (c) =>
        c.email ? (
          <a
            href={`mailto:${c.email}`}
            className="inline-flex items-center gap-1 text-sm text-brand-blue hover:underline"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate max-w-[140px]">{c.email}</span>
          </a>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "phone",
      header: "Phone",
      cell: (c) =>
        c.phone ? (
          <a
            href={`tel:${c.phone}`}
            className="inline-flex items-center gap-1 text-sm text-brand-ink hover:text-brand-blue"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-brand-muted" />
            {c.phone}
          </a>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "source",
      header: "Source",
      sortable: true,
      sortValue: (c) => c.source ?? "",
      cell: (c) =>
        c.source ? (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {c.source}
          </span>
        ) : (
          <span className="text-brand-muted">—</span>
        ),
    },
    {
      key: "last_contacted",
      header: "Last Contact",
      sortable: true,
      sortValue: (c) => c.last_contacted_at ?? c.created_at,
      cell: (c) => <RelativeDate iso={c.last_contacted_at ?? c.created_at} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: "w-12",
      cell: (c) => (
        <RowActions
          actions={[
            { label: "View contact", href: `/app/contacts/${c.id}`, icon: <Eye className="h-3.5 w-3.5" /> },
            { label: "Edit", href: `/app/contacts/${c.id}?edit=1`, icon: <Edit className="h-3.5 w-3.5" /> },
            { label: "Send email", href: `mailto:${c.email}`, icon: <Mail className="h-3.5 w-3.5" /> },
            { label: "Delete", destructive: true, icon: <Trash2 className="h-3.5 w-3.5" /> },
          ]}
        />
      ),
    },
  ];

  return (
    <DashboardShell
      title="Contacts"
      subtitle="People you sell to, work with, or follow up with."
      actions={
        <Link href="/app/contacts?create=contact" className="btn-primary h-9 px-4 text-sm">
          + New Contact
        </Link>
      }
      right={
        total === 0 ? undefined : (
          <div className="space-y-6">
            <InsightPanel title="Completeness">
              <BreakdownRow
                label="Have email"
                value={formatNumber(withEmail)}
                percent={total > 0 ? (withEmail / total) * 100 : 0}
              />
              <BreakdownRow
                label="Have phone"
                value={formatNumber(withPhone)}
                percent={total > 0 ? (withPhone / total) * 100 : 0}
              />
            </InsightPanel>
            {topSources.length > 0 && (
              <InsightPanel title="Top sources">
                {topSources.map((s) => (
                  <BreakdownRow
                    key={s.source}
                    label={s.source}
                    value={formatNumber(s.count)}
                    percent={total > 0 ? (s.count / total) * 100 : 0}
                  />
                ))}
              </InsightPanel>
            )}
          </div>
        )
      }
    >
      {/* KPI cards */}
      <MetricGrid
        metrics={[
          {
            label: "Total Contacts",
            value: formatNumber(total),
            icon: <Users className="h-5 w-5" />,
            iconBg: "bg-blue-100 text-blue-600",
            sparklineColor: "#2563EB",
          },
          {
            label: "With Email",
            value: formatNumber(withEmail),
            icon: <Mail className="h-5 w-5" />,
            iconBg: "bg-violet-100 text-violet-600",
            sparklineColor: "#7C3AED",
          },
          {
            label: "With Phone",
            value: formatNumber(withPhone),
            icon: <Phone className="h-5 w-5" />,
            iconBg: "bg-teal-100 text-teal-600",
            sparklineColor: "#0F9F9A",
          },
          {
            label: "Starred",
            value: formatNumber(starred),
            icon: <Star className="h-5 w-5" />,
            iconBg: "bg-amber-100 text-amber-600",
            sparklineColor: "#D97706",
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filtered}
        getRowKey={(r) => r.id}
        searchable
        searchPlaceholder="Search by name, email, company, title…"
        pageSize={25}
        scope="contacts"
        exportable
        searchParams={sp}
        entityLabel="contacts"
        statusTabs={
          <StatusTabs tabs={tabDefs} paramName="tab" allValue="all" />
        }
        toolbarActions={
          sourceOptions.length > 0 ? (
            <StatusFilter
              options={sourceOptions}
              paramName="source"
              mode="multi"
              allLabel="All sources"
            />
          ) : undefined
        }
        empty={
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No contacts yet"
            description="Track every person you interact with — leads, prospects, vendors, partners."
            action={
              <Link href="/app/contacts?create=contact" className="btn-primary">
                Add contact
              </Link>
            }
          />
        }
      />
      <ContactDrawer />
    </DashboardShell>
  );
}
