import Link from "next/link";
import {
  ArrowUpRight,
  Hammer,
  ClipboardList,
  FileText,
  CalendarDays,
  Package,
  Users,
  CheckSquare,
  ShoppingCart,
  Truck,
  Shield,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { ModuleOverviewGrid } from "@/components/modules/module-overview-grid";
import { MetricCard } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getWorkspaceTableCounts } from "@/lib/services/module-counts";
import {
  listProjects,
  listWorkOrders,
  listEstimates,
  listVendors,
} from "@/lib/services/verticals";

export const metadata = { title: "Field Service" };

const MODULES = [
  { key: "projects", href: "/app/field-service/projects", icon: Hammer, label: "Projects", description: "Track all active and planned projects.", color: "text-brand-blue", bg: "bg-blue-50" },
  { key: "workOrders", href: "/app/field-service/work-orders", icon: ClipboardList, label: "Work Orders", description: "Dispatch and manage job tasks.", color: "text-brand-violet", bg: "bg-violet-50" },
  { key: "fieldJobs", href: "/app/field-service/field-jobs", icon: Hammer, label: "Field Jobs", description: "Jobs dispatched to the field.", color: "text-brand-cyan", bg: "bg-cyan-50" },
  { key: "fieldJobs", href: "/app/field-service/scheduling", icon: CalendarDays, label: "Scheduling", description: "Crew and equipment scheduling.", color: "text-emerald-700", bg: "bg-emerald-50" },
  { key: "estimates", href: "/app/field-service/estimates", icon: FileText, label: "Estimates", description: "Quotes and cost estimates.", color: "text-amber-700", bg: "bg-amber-50" },
  { key: "proposals", href: "/app/field-service/proposals", icon: FileText, label: "Proposals", description: "Client proposals and bids.", color: "text-orange-700", bg: "bg-orange-50", state: "setup_required" as const },
  { key: "contracts", href: "/app/field-service/contracts", icon: FileText, label: "Contracts", description: "Signed agreements and SOWs.", color: "text-rose-700", bg: "bg-rose-50", state: "setup_required" as const },
  { key: "inspections", href: "/app/field-service/inspections", icon: CheckSquare, label: "Inspections", description: "Job site and quality inspections.", color: "text-teal-700", bg: "bg-teal-50" },
  { key: "purchaseOrders", href: "/app/field-service/purchase-orders", icon: ShoppingCart, label: "Purchase Orders", description: "Materials and supply orders.", color: "text-indigo-700", bg: "bg-indigo-50" },
  { key: "fieldJobs", href: "/app/field-service/logistics", icon: Truck, label: "Logistics", description: "Fleet and delivery tracking.", color: "text-slate-600", bg: "bg-slate-100" },
  { key: "inventory", href: "/app/field-service/assets", icon: Package, label: "Assets", description: "Equipment and tools registry.", color: "text-purple-700", bg: "bg-purple-50" },
  { key: "vendors", href: "/app/field-service/vendors", icon: Users, label: "Vendors", description: "Subcontractors and suppliers.", color: "text-pink-700", bg: "bg-pink-50" },
  { key: "inventory", href: "/app/field-service/inventory", icon: Package, label: "Inventory", description: "Parts and materials tracking.", color: "text-yellow-700", bg: "bg-yellow-50" },
  { key: "safety", href: "/app/field-service/safety", icon: Shield, label: "Safety", description: "Incident reports and compliance.", color: "text-red-700", bg: "bg-red-50" },
];

export default async function FieldServicePage() {
  const ctx = await requireWorkspaceContext();
  const [projects, workOrders, estimates, vendors, moduleCounts] = await Promise.all([
    listProjects(ctx.workspace.id),
    listWorkOrders(ctx.workspace.id),
    listEstimates(ctx.workspace.id),
    listVendors(ctx.workspace.id),
    getWorkspaceTableCounts(ctx.workspace.id, [
      { key: "fieldJobs", table: "field_jobs" },
      { key: "inspections", table: "inspections" },
      { key: "purchaseOrders", table: "purchase_orders" },
      { key: "inventory", table: "inventory_items" },
      { key: "safety", table: "safety_incidents" },
    ]),
  ]);

  const activeProjects = projects.filter((p) => (p as any).status === "active").length;
  const openWorkOrders = workOrders.filter((w) => (w as any).status !== "completed").length;
  const pendingEstimates = estimates.filter((e) => (e as any).status === "draft" || (e as any).status === "sent").length;
  const totalEstimateValue = estimates.reduce((s, e) => s + Number((e as any).amount ?? 0), 0);
  const activeVendors = vendors.filter((v) => (v as any).status === "active").length;

  const recentProjects = (projects as any[]).slice(0, 5);
  const urgentOrders = (workOrders as any[])
    .filter((w) => w.priority === "urgent" || w.priority === "high")
    .slice(0, 5);
  const liveCounts: Record<string, number | null> = {
    projects: projects.length,
    workOrders: workOrders.length,
    estimates: estimates.length,
    vendors: vendors.length,
    fieldJobs: moduleCounts.fieldJobs?.count ?? null,
    inspections: moduleCounts.inspections?.count ?? null,
    purchaseOrders: moduleCounts.purchaseOrders?.count ?? null,
    inventory: moduleCounts.inventory?.count ?? null,
    safety: moduleCounts.safety?.count ?? null,
  };
  const moduleItems = MODULES.map((module) => ({
    href: module.href,
    icon: module.icon,
    label: module.label,
    description: module.description,
    iconClassName: module.color,
    iconBgClassName: module.bg,
    recordCount: module.state === "setup_required" ? undefined : liveCounts[module.key],
    state: module.state,
  }));

  return (
    <DashboardShell
      eyebrow="Field Service"
      title="Field Service"
      subtitle="Projects, work orders, scheduling, and field operations."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active Projects"
          value={formatNumber(activeProjects)}
          hint={`${formatNumber(projects.length)} total`}
          icon={<Hammer className="h-4 w-4" />}
        />
        <MetricCard
          label="Open Work Orders"
          value={formatNumber(openWorkOrders)}
          hint={`${formatNumber(workOrders.length)} total`}
          icon={<ClipboardList className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Pending Estimates"
          value={formatNumber(pendingEstimates)}
          hint={formatCurrency(totalEstimateValue) + " total value"}
          icon={<FileText className="h-4 w-4" />}
          iconBg="bg-amber-50 text-amber-700"
        />
        <MetricCard
          label="Vendors"
          value={formatNumber(activeVendors)}
          hint={`${formatNumber(vendors.length)} total`}
          icon={<Users className="h-4 w-4" />}
          iconBg="bg-emerald-50 text-emerald-700"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Recent Projects"
          subtitle="Active and recent field projects"
          action={
            <Link href="/app/field-service/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
              All projects <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recentProjects.length === 0 ? (
            <p className="py-6 text-center text-sm text-brand-muted">No projects yet. Create your first project to get started.</p>
          ) : (
            <div className="divide-y divide-brand-border">
              {recentProjects.map((p: any) => (
                <div key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand-blue">
                    <Hammer className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-brand-deep">{p.name}</div>
                    <div className="text-xs text-brand-muted">{p.client_name ?? "No client"}</div>
                  </div>
                  <Badge tone={p.status === "completed" ? "green" : p.status === "active" ? "blue" : "slate"}>
                    {String(p.status).replace(/_/g, " ")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="High-Priority Work Orders"
          subtitle="Urgent and high-priority jobs"
          action={
            <Link href="/app/field-service/work-orders" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
              All orders <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {urgentOrders.length === 0 ? (
            <p className="py-6 text-center text-sm text-brand-muted">No urgent work orders. All jobs are on track.</p>
          ) : (
            <div className="divide-y divide-brand-border">
              {urgentOrders.map((w: any) => (
                <div key={w.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                    <ClipboardList className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-brand-deep">{w.title}</div>
                    <div className="text-xs text-brand-muted">{w.project_name ?? "No project"}</div>
                  </div>
                  <Badge tone={w.priority === "urgent" ? "red" : "amber"}>{w.priority}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <ModuleOverviewGrid items={moduleItems} />
    </DashboardShell>
  );
}
