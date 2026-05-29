import Link from "next/link";
import { Database, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type ModuleRow = Record<string, unknown> & { id: string };
type FilterValue = string | number | boolean;
type ModuleQuery = {
  eq: (column: string, value: FilterValue) => ModuleQuery;
  order: (
    column: string,
    opts: { ascending: boolean; nullsFirst?: boolean }
  ) => Promise<{ data: ModuleRow[] | null; error: { message: string } | null }>;
};

interface ModuleField {
  key: string;
  label: string;
  type?: "text" | "status" | "badge" | "currency" | "date" | "datetime";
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
}: ModuleDataPageProps) {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const client = supabase as unknown as {
    from: (name: string) => {
      select: (columns: string) => {
        eq: (column: string, value: FilterValue) => ModuleQuery;
      };
    };
  };

  let query = client
    .from(table)
    .select("*")
    .eq("workspace_id", ctx.workspace.id);

  for (const filter of filters) {
    query = query.eq(filter.column, filter.value);
  }

  const { data, error } = await query.order(orderBy, {
    ascending: false,
    nullsFirst: false,
  });

  if (error) {
    throw new Error(error.message);
  }

  const rows = data ?? [];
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        meta={
          <span className="pill bg-white text-brand-muted ring-1 ring-brand-border">
            {rows.length} records
          </span>
        }
        actions={
          <>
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
          </>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
        searchable
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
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
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Number(value));
  }
  if (type === "date" || type === "datetime") {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value);
    return type === "date" ? date.toLocaleDateString() : date.toLocaleString();
  }
  return String(value).replace(/_/g, " ");
}
