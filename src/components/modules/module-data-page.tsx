import Link from "next/link";
import { Database, Plus, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusTabs, type TabItem } from "@/components/ui/status-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getUserPreferences } from "@/lib/services/preferences";

type ModuleRow = Record<string, unknown> & { id: string };
type FilterValue = string | number | boolean;
type ModuleQuery = {
  eq: (column: string, value: FilterValue) => ModuleQuery;
  ilike: (column: string, pattern: string) => ModuleQuery;
  order: (
    column: string,
    opts: { ascending: boolean; nullsFirst?: boolean }
  ) => Promise<{ data: ModuleRow[] | null; error: { message: string } | null }>;
};

export interface ModuleField {
  key: string;
  label: string;
  type?: "text" | "status" | "badge" | "currency" | "date" | "datetime";
}

export interface ModuleStatusTab {
  value: string;
  label: string;
}

interface ModuleDataPageProps {
  title: string;
  subtitle: string;
  table: string;
  fields: ModuleField[];
  titleField: string;
  emptyTitle: string;
  emptyDescription: string;
  backHref?: string;
  createHref?: string;
  orderBy?: string;
  filters?: Array<{ column: string; value: FilterValue }>;
  /** Field used for status tab counts. Defaults to "status". */
  statusField?: string;
  /** Manually defined tabs. Auto-detected from data when not provided. */
  statusTabs?: ModuleStatusTab[];
  /** Search params from the page (for URL-based filtering). */
  searchParams?: Record<string, string | string[] | undefined>;
  /** Field to apply text search on. Defaults to titleField. */
  searchField?: string;
  /** Records per page. Defaults to 20. */
  pageSize?: number;
}

function sp(v: string | string[] | undefined): string {
  if (!v) return "";
  return Array.isArray(v) ? (v[0] ?? "") : v;
}

export async function ModuleDataPage({
  title,
  subtitle,
  table,
  fields,
  titleField,
  emptyTitle,
  emptyDescription,
  backHref,
  createHref,
  orderBy = "created_at",
  filters = [],
  statusField = "status",
  statusTabs: staticTabs,
  searchParams = {},
  searchField,
  pageSize,
}: ModuleDataPageProps) {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  // Respect the user's "items per page" preference when the page doesn't
  // explicitly set a pageSize.
  const prefs = await getUserPreferences(ctx.user.id);
  const effectivePageSize = pageSize ?? prefs.items_per_page;

  const client = supabase as unknown as {
    from: (name: string) => {
      select: (columns: string) => {
        eq: (column: string, value: FilterValue) => ModuleQuery;
      };
    };
  };

  // Read URL params
  const activeStatus = sp(searchParams?.status);
  const searchQ = sp(searchParams?.q);
  const pageNum = Math.max(1, parseInt(sp(searchParams?.page) || "1", 10));

  // Build query
  let query = client
    .from(table)
    .select("*")
    .eq("workspace_id", ctx.workspace.id);

  for (const filter of filters) {
    query = query.eq(filter.column, filter.value);
  }

  if (activeStatus && activeStatus !== "all") {
    query = query.eq(statusField, activeStatus);
  }

  // Note: ilike for server-side search is best-effort; module pages may add client search too.
  const { data, error } = await query.order(orderBy, {
    ascending: false,
    nullsFirst: false,
  });

  if (error) throw new Error(error.message);

  // Client-side text filter (ilike not available on all tables via this generic path)
  let rows = data ?? [];
  const sField = searchField ?? titleField;
  if (searchQ) {
    const lower = searchQ.toLowerCase();
    rows = rows.filter((row) =>
      String(row[sField] ?? "")
        .toLowerCase()
        .includes(lower)
    );
  }

  // Build status tab counts from full dataset (before status filter)
  const allRows = data ?? [];
  let tabs: TabItem[] = [];
  if (staticTabs) {
    tabs = staticTabs.map((t) => ({
      ...t,
      count:
        t.value === "all"
          ? allRows.length
          : allRows.filter((r) => String(r[statusField] ?? "") === t.value).length,
    }));
  } else {
    const statusCounts: Record<string, number> = {};
    for (const row of allRows) {
      const s = String(row[statusField] ?? "unknown");
      statusCounts[s] = (statusCounts[s] ?? 0) + 1;
    }
    if (Object.keys(statusCounts).length > 1) {
      tabs = [
        { value: "all", label: "All", count: allRows.length },
        ...Object.entries(statusCounts).map(([value, count]) => ({
          value,
          label: value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          count,
        })),
      ];
    }
  }

  // Paginate
  const totalCount = rows.length;
  const offset = (pageNum - 1) * effectivePageSize;
  const pageRows = rows.slice(offset, offset + effectivePageSize);

  const columns: Column<ModuleRow>[] = [
    {
      key: titleField,
      header: "Name",
      cell: (row) => (
        <span className="font-medium text-brand-deep">
          {formatValue(row[titleField], "text")}
        </span>
      ),
      searchValue: (row) => String(row[titleField] ?? ""),
    },
    ...fields
      .filter((field) => field.key !== titleField)
      .map((field): Column<ModuleRow> => ({
        key: field.key,
        header: field.label,
        cell: (row) => renderField(row[field.key], field.type),
      })),
  ];

  const tabStrip =
    tabs.length > 0 ? (
      <StatusTabs tabs={tabs} paramName="status" allValue="all" />
    ) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill bg-brand-surface text-brand-muted ring-1 ring-brand-border">
              {totalCount.toLocaleString()} records
            </span>
            {activeStatus && activeStatus !== "all" ? (
              <span className="pill bg-blue-50 text-brand-blue ring-1 ring-blue-100 capitalize">
                {activeStatus.replace(/_/g, " ")}
              </span>
            ) : null}
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            {backHref ? (
              <Link href={backHref} className="btn-secondary h-9 px-3 text-sm">
                Back
              </Link>
            ) : null}
            {createHref ? (
              <Link href={createHref} className="btn-primary h-9 px-3 text-sm">
                <Plus className="h-4 w-4" />
                New
              </Link>
            ) : null}
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={pageRows}
        getRowKey={(row) => row.id}
        searchable
        searchPlaceholder={`Search ${title.toLowerCase()}…`}
        statusTabs={tabStrip}
        exportable
        total={totalCount}
        pageSize={effectivePageSize}
        entityLabel={title.toLowerCase()}
        toolbarActions={
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-surface px-3 text-sm font-medium text-brand-muted shadow-sm transition-colors hover:border-brand-blue/40 hover:bg-brand-subtle hover:text-brand-ink"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        }
        empty={
          <EmptyState
            icon={<Database className="h-5 w-5" />}
            title={emptyTitle}
            description={emptyDescription}
          />
        }
      />
    </div>
  );
}

function renderField(value: unknown, type: ModuleField["type"]) {
  if (type === "status") {
    return <StatusBadge status={String(value ?? "unknown")} />;
  }
  if (type === "badge") {
    return <Badge tone="slate">{formatValue(value, "text")}</Badge>;
  }
  return formatValue(value, type);
}

function formatValue(value: unknown, type: ModuleField["type"]) {
  if (value === null || value === undefined || value === "") return "—";
  if (type === "currency") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Number(value));
  }
  if (type === "date" || type === "datetime") {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value);
    return type === "date"
      ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  return String(value).replace(/_/g, " ");
}
