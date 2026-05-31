import { initialsFrom, formatNumber } from "@/lib/utils";

export interface IntegrationItem {
  id: string;
  provider: string;
  name: string;
  logo_url: string | null;
  status: string;
  externalAccount: string | null;
  accountCount: number;
}

interface IntegrationRowProps {
  integration: IntegrationItem;
  /** Optional override map: provider key → favicon domain */
  logoDomains?: Record<string, string>;
}

const DEFAULT_LOGO_DOMAINS: Record<string, string> = {
  canva: "canva.com",
  docusign: "docusign.com",
  dropbox: "dropbox.com",
  google: "google.com",
  google_workspace: "workspace.google.com",
  hubspot: "hubspot.com",
  mailchimp: "mailchimp.com",
  meta: "meta.com",
  meta_ads: "facebook.com",
  microsoft: "microsoft.com",
  microsoft_365: "microsoft365.com",
  quickbooks: "quickbooks.intuit.com",
  salesforce: "salesforce.com",
  slack: "slack.com",
  stripe: "stripe.com",
  zapier: "zapier.com",
};

function providerLogo(provider: string, domains = DEFAULT_LOGO_DOMAINS) {
  const key = provider.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const domain = domains[key];
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : null;
}

function titleCase(value: string) {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * A single integration row — logo, name, account detail, and connection status badge.
 * Reusable in any panel that lists integrations.
 */
export function IntegrationRow({ integration, logoDomains }: IntegrationRowProps) {
  const connected = integration.status === "connected";
  const src = integration.logo_url ?? providerLogo(integration.provider, logoDomains);

  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      {/* Logo */}
      {src ? (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-surface shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-5 w-5 object-contain" />
        </span>
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-brand-blue">
          {initialsFrom(integration.name)}
        </span>
      )}

      {/* Name + account */}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-brand-deep">
          {integration.name}
        </div>
        <div className="truncate text-xs text-brand-muted">
          {integration.externalAccount ??
            `${formatNumber(integration.accountCount)} linked accounts`}
        </div>
      </div>

      {/* Status badge */}
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${
          connected ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            connected ? "bg-emerald-500" : "bg-amber-500"
          }`}
        />
        {connected ? "Connected" : titleCase(integration.status)}
      </span>
    </div>
  );
}
