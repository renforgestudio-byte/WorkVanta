import Link from "next/link";
import { Plug2, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { MetricCard } from "@/components/ui/metric-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { InsightPanel } from "@/components/ui/insight-panel";
import { TabBar } from "@/components/ui/tabs";
import { formatNumber } from "@/lib/utils";
import {
  isGoogleOAuthConfigured,
  isMicrosoftOAuthConfigured,
  isSlackOAuthConfigured,
} from "@/lib/env";
import { DisconnectButton } from "@/components/admin/disconnect-button";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listIntegrationCatalog } from "@/lib/services";

type Row = Awaited<ReturnType<typeof listIntegrationCatalog>>[number];

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const sp = await searchParams;
  const rows = await listIntegrationCatalog(ctx.workspace.id);
  const tab = sp.tab ?? "all";
  const q = (sp.q ?? "").toLowerCase();

  const connected = rows.filter(
    (r) => r.connection && r.connection.status === "connected"
  );
  const notConnected = rows.filter(
    (r) => !r.connection || r.connection.status !== "connected"
  );

  const visible = rows.filter((r) => {
    if (tab === "connected" && !(r.connection?.status === "connected"))
      return false;
    if (tab === "not_connected" && r.connection?.status === "connected")
      return false;
    if (q) {
      const blob =
        `${r.name} ${r.category} ${r.description ?? ""}`.toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });

  const lastSyncTimes = rows
    .map((r) => r.connection?.last_sync_at)
    .filter(Boolean) as string[];
  const lastSync =
    lastSyncTimes.length === 0
      ? "Never"
      : new Date(
          Math.max(...lastSyncTimes.map((t) => new Date(t).getTime()))
        ).toLocaleString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        subtitle="Connect and manage third-party apps and services."
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard
          label="Total Integrations"
          value={formatNumber(rows.length)}
        />
        <MetricCard
          label="Connected"
          value={formatNumber(connected.length)}
          iconBg="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Not Connected"
          value={formatNumber(notConnected.length)}
          iconBg="bg-slate-100 text-slate-700"
        />
        <MetricCard label="Data Syncs Today" value="0" iconBg="bg-blue-50 text-brand-blue" />
        <MetricCard label="Last Sync" value={lastSync} iconBg="bg-violet-50 text-brand-violet" />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <TabBar
          tabs={[
            { key: "all", label: "All", count: rows.length },
            { key: "connected", label: "Connected", count: connected.length },
            {
              key: "not_connected",
              label: "Not Connected",
              count: notConnected.length,
            },
          ]}
          activeKey={tab}
        />
        <form className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search integrations…"
            className="input h-9 pl-9"
          />
          <input type="hidden" name="tab" value={tab} />
        </form>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.length === 0 ? (
            <Card>
              <CardBody>
                <p className="py-6 text-center text-sm text-brand-muted">
                  No integrations match your filter.
                </p>
              </CardBody>
            </Card>
          ) : (
            visible.map((row) => (
              <IntegrationRow key={row.id} row={row} />
            ))
          )}
        </div>

        <div className="space-y-4">
          <InsightPanel title="Integration health">
            <p className="text-sm text-brand-muted">
              {connected.length === 0
                ? "Nothing connected yet."
                : `${connected.length} integration${
                    connected.length === 1 ? "" : "s"
                  } currently syncing.`}
            </p>
          </InsightPanel>
          <InsightPanel title="Need help?">
            <p className="text-sm text-brand-muted">
              Each integration requires its own OAuth or API credentials. Once
              configured server-side, click <strong>Connect</strong> to
              authorize.
            </p>
          </InsightPanel>
        </div>
      </div>
    </div>
  );
}

function oauthStartFor(provider: string): string | null {
  if (provider === "google_workspace" && isGoogleOAuthConfigured()) {
    return "/api/oauth/google/start";
  }
  if (provider === "microsoft_365" && isMicrosoftOAuthConfigured()) {
    return "/api/oauth/ms365/start";
  }
  if (provider === "slack" && isSlackOAuthConfigured()) {
    return "/api/oauth/slack/start";
  }
  return null;
}

function IntegrationRow({ row }: { row: Row }) {
  const status =
    row.connection?.status === "connected"
      ? "connected"
      : row.connection?.status === "error"
        ? "error"
        : "not_connected";

  const startHref = oauthStartFor(row.provider as string);

  return (
    <Card>
      <CardHeader
        title={
          <Link
            href={`/app/integrations/${row.provider}`}
            className="flex items-center gap-2 hover:text-brand-blue"
          >
            <Plug2 className="h-4 w-4 text-brand-blue" />
            {row.name}
          </Link>
        }
        subtitle={row.category}
        action={
          <Badge
            tone={
              status === "connected"
                ? "green"
                : status === "error"
                  ? "red"
                  : "slate"
            }
          >
            {status === "connected"
              ? "Connected"
              : status === "error"
                ? "Error"
                : "Not connected"}
          </Badge>
        }
      />
      <CardBody>
        <p className="text-sm text-brand-muted">{row.description}</p>
        <div className="mt-4 flex items-center justify-between text-xs text-brand-muted">
          <span>
            {row.connection?.last_sync_at
              ? `Last sync ${new Date(row.connection.last_sync_at).toLocaleString()}`
              : "Never synced"}
          </span>
          {status === "connected" ? (
            <DisconnectButton
              integrationId={row.id as string}
              providerName={row.name as string}
            />
          ) : startHref ? (
            <Link
              href={startHref}
              className="text-sm font-medium text-brand-blue"
            >
              Connect
            </Link>
          ) : (
            <button
              type="button"
              className="text-sm font-medium text-brand-muted"
              disabled
              title="OAuth credentials required server-side"
            >
              Requires setup
            </button>
          )}
        </div>
        {row.connection?.last_error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {row.connection.last_error}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
