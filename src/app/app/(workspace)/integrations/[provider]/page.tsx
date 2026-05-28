import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plug2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { DisconnectButton } from "@/components/admin/disconnect-button";
import { MetaPageLinkForm } from "@/components/integrations/meta-page-link-form";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getIntegrationDetail,
  listMetaPageLinks,
} from "@/lib/services";
import {
  isGoogleOAuthConfigured,
  isMicrosoftOAuthConfigured,
  isSlackOAuthConfigured,
  isMetaLeadAdsConfigured,
} from "@/lib/env";

interface MetaPageLink {
  id: string;
  page_id: string;
  page_name: string | null;
  form_id: string | null;
  last_seen_at: string | null;
  created_at: string;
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

export default async function IntegrationDetailPage({
  params,
}: {
  params: Promise<{ provider: string }>;
}) {
  const { provider } = await params;
  const ctx = await requireWorkspaceContext();
  const detail = await getIntegrationDetail(ctx.workspace.id, provider);
  if (!detail) notFound();

  const { integration, connection } = detail;
  const connected = connection?.status === "connected";
  const startHref = oauthStartFor(provider);
  const isMeta = provider === "meta_lead_ads";
  const metaLinks = isMeta
    ? ((await listMetaPageLinks(ctx.workspace.id)) as MetaPageLink[])
    : [];

  return (
    <div className="space-y-6">
      <Link
        href="/app/integrations"
        className="inline-flex items-center gap-1 text-sm text-brand-blue"
      >
        <ArrowLeft className="h-4 w-4" />
        All integrations
      </Link>

      <PageHeader
        title={integration.name as string}
        subtitle={integration.description as string}
        actions={
          <Badge
            tone={
              connected ? "green" : connection?.status === "error" ? "red" : "slate"
            }
          >
            {connected
              ? "Connected"
              : connection?.status === "error"
                ? "Error"
                : "Not connected"}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <Plug2 className="h-4 w-4 text-brand-blue" />
                Connection
              </span>
            }
            subtitle={integration.category as string}
          />
          <CardBody className="space-y-4">
            {connected ? (
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Stat
                  label="Account"
                  value={connection?.external_account_label ?? "—"}
                />
                <Stat
                  label="Connected at"
                  value={
                    connection?.connected_at
                      ? new Date(connection.connected_at).toLocaleString()
                      : "—"
                  }
                />
                <Stat
                  label="Last sync"
                  value={
                    connection?.last_sync_at
                      ? new Date(connection.last_sync_at).toLocaleString()
                      : "Never"
                  }
                />
                <Stat
                  label="Scopes"
                  value={
                    Array.isArray(connection?.scopes) && connection.scopes.length
                      ? (connection.scopes as string[]).join(", ")
                      : "—"
                  }
                />
              </dl>
            ) : (
              <p className="text-sm text-brand-muted">
                Not connected yet. Use the action below to authorize this
                provider.
              </p>
            )}

            {connection?.last_error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {connection.last_error}
              </p>
            ) : null}

            <div className="flex items-center gap-3">
              {connected ? (
                <DisconnectButton
                  integrationId={integration.id as string}
                  providerName={integration.name as string}
                />
              ) : startHref ? (
                <Link href={startHref} className="btn-primary">
                  Connect {integration.name as string}
                </Link>
              ) : isMeta && isMetaLeadAdsConfigured() ? (
                <span className="text-sm text-brand-muted">
                  Configure Meta page links below.
                </span>
              ) : (
                <span className="text-sm text-brand-muted">
                  Requires setup — add provider credentials to the server env.
                </span>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="About this integration" />
          <CardBody>
            <ul className="space-y-2 text-sm text-brand-ink">
              <li>
                <strong>Provider:</strong> {integration.provider as string}
              </li>
              <li>
                <strong>Category:</strong> {integration.category as string}
              </li>
              <li>
                <strong>OAuth:</strong>{" "}
                {integration.oauth_required ? "Required" : "Not required"}
              </li>
            </ul>
          </CardBody>
        </Card>
      </div>

      {isMeta ? (
        <Card>
          <CardHeader
            title="Meta page mappings"
            subtitle="Link a Facebook page to this workspace so Lead Ads webhook events route here."
          />
          <CardBody>
            {!isMetaLeadAdsConfigured() ? (
              <SetupRequiredState
                title="Meta webhook env not configured"
                description="Set META_APP_SECRET, META_VERIFY_TOKEN, and META_PAGE_ACCESS_TOKEN in your server env to enable Lead Ads ingestion."
              />
            ) : (
              <MetaPageLinkForm links={metaLinks} />
            )}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-brand-ink">{value}</dd>
    </div>
  );
}
