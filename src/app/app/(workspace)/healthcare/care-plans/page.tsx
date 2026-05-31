import { ClipboardList } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-grid";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCarePlans } from "@/lib/services/verticals";
import { recordPhiAccess } from "@/app/actions/phi";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Care Plans" };

interface Row {
  id: string;
  title: string;
  status: string;
  review_date: string | null;
  patient_name: string | null;
}

export default async function CarePlansPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireWorkspaceContext();
  const sp = searchParams ? await searchParams : {};
  const rows = (await listCarePlans(ctx.workspace.id)) as unknown as Row[];
  await recordPhiAccess({ patientId: null, entityType: "care_plan_list" });

  const active = rows.filter((r) => r.status === "active").length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const needsReview = rows.filter((r) => {
    if (!r.review_date) return false;
    return new Date(r.review_date) <= new Date();
  }).length;

  const columns: Column<Row>[] = [
    {
      key: "patient_name",
      header: "Patient",
      sortable: true,
      sortValue: (r) => r.patient_name ?? "",
      searchValue: (r) => `${r.patient_name ?? ""} ${r.title}`,
      cell: (r) => <span className="font-medium text-brand-ink">{r.patient_name ?? "—"}</span>,
    },
    {
      key: "title",
      header: "Care plan",
      sortable: true,
      sortValue: (r) => r.title,
      cell: (r) => r.title,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === "active" ? "green" : r.status === "completed" ? "blue" : "slate"}>
          {r.status.replace(/_/g, " ")}
        </Badge>
      ),
    },
    {
      key: "review_date",
      header: "Review date",
      sortable: true,
      sortValue: (r) => r.review_date ?? "",
      cell: (r) => (r.review_date ? new Date(r.review_date).toLocaleDateString() : "—"),
    },
  ];

  return (
    <DashboardShell
      title="Care Plans"
      subtitle="Patient care plans and goals. Access is audit-logged."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Active Plans" value={formatNumber(active)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Completed" value={formatNumber(completed)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Due for Review" value={formatNumber(needsReview)} icon={<ClipboardList className="h-4 w-4" />} iconBg="bg-amber-50 text-amber-700" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        searchable
        searchParams={sp}
        searchPlaceholder="Search by patient or plan title…"
        pageSize={25}
        scope="healthcare-care-plans"
        empty={
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No care plans yet"
            description="Build care plans with goals, tasks, and review dates."
          />
        }
      />
    </DashboardShell>
  );
}
