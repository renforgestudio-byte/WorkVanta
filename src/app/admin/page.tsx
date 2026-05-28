import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Dashboard" };

interface CountResult {
  count: number | null;
}

export default async function AdminDashboardPage() {
  const supabase = await createServerClient();

  const [
    workspaces,
    activeSubs,
    cmsPages,
    pendingUpdates,
    integrations,
    integrationConnections,
    recentAudits,
  ] = await Promise.all([
    supabase.from("workspaces").select("id", { count: "exact", head: true }),
    supabase
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase.from("cms_pages").select("id", { count: "exact", head: true }),
    supabase
      .from("platform_updates")
      .select("id", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase.from("integrations").select("provider, status"),
    supabase
      .from("integration_connections")
      .select("provider, status, last_error"),
    supabase
      .from("audit_logs")
      .select("id, action, resource, actor_id, workspace_id, created_at, metadata")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const totalWorkspaces = (workspaces as CountResult).count ?? 0;
  const activeSubsCount = (activeSubs as CountResult).count ?? 0;
  const cmsPagesCount = (cmsPages as CountResult).count ?? 0;
  const pendingUpdatesCount = (pendingUpdates as CountResult).count ?? 0;

  const connectionsByStatus = (integrationConnections.data ?? []).reduce<
    Record<string, number>
  >((acc, row) => {
    const s = String((row as { status: string }).status);
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Super Admin"
        description="Platform health, CMS content, pricing, and tenant oversight."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Workspaces" value={totalWorkspaces.toLocaleString()} />
        <MetricCard
          label="Active subscriptions"
          value={activeSubsCount.toLocaleString()}
        />
        <MetricCard label="CMS pages" value={cmsPagesCount.toLocaleString()} />
        <MetricCard
          label="Pending updates"
          value={pendingUpdatesCount.toLocaleString()}
        />
      </div>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-brand-deep">
                Recent activity
              </h2>
              <p className="text-xs text-brand-muted">
                Last 10 audit events across the platform.
              </p>
            </div>
            <Link
              href="/admin/audit"
              className="text-xs font-medium text-brand-blue hover:underline"
            >
              View all
            </Link>
          </div>
          {recentAudits.data && recentAudits.data.length > 0 ? (
            <ul className="divide-y divide-brand-border">
              {(recentAudits.data as Array<{
                id: string;
                action: string;
                resource: string | null;
                created_at: string;
                workspace_id: string | null;
              }>).map((row) => (
                <li key={row.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-brand-ink">
                      {row.action}
                    </div>
                    <div className="truncate text-xs text-brand-muted">
                      {row.resource ?? (row.workspace_id ? `workspace:${row.workspace_id.slice(0, 8)}` : "platform")}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs text-brand-muted">
                    {new Date(row.created_at).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center text-sm text-brand-muted">
              No audit events yet.
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-muted" />
            <h2 className="text-sm font-semibold text-brand-deep">
              Integration health
            </h2>
          </div>
          {Object.keys(connectionsByStatus).length > 0 ? (
            <ul className="space-y-2">
              {Object.entries(connectionsByStatus).map(([status, count]) => (
                <li
                  key={status}
                  className="flex items-center justify-between text-sm"
                >
                  <Badge
                    tone={
                      status === "connected"
                        ? "green"
                        : status === "error"
                          ? "red"
                          : "slate"
                    }
                  >
                    {status.replace(/_/g, " ")}
                  </Badge>
                  <span className="font-medium text-brand-ink">
                    {count.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-6 text-center text-sm text-brand-muted">
              No live integration connections yet.
            </div>
          )}
          <div className="mt-4 border-t border-brand-border pt-3">
            <div className="text-xs text-brand-muted">
              Catalog providers: {(integrations.data ?? []).length}
            </div>
            <Link
              href="/admin/integrations"
              className="mt-1 inline-block text-xs font-medium text-brand-blue hover:underline"
            >
              Manage catalog →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
