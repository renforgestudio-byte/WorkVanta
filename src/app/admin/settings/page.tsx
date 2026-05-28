import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Plug2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { requireSuperAdmin } from "@/lib/auth/super-admin";
import {
  env,
  isAIProviderConfigured,
  isAiByokConfigured,
  isGoogleOAuthConfigured,
  isMetaOAuthConfigured,
  isMicrosoftOAuthConfigured,
  isResendConfigured,
  isSlackOAuthConfigured,
  isStripeConfigured,
  isSupabaseConfigured,
  isSuperAdminConfigured,
  isTwilioConfigured,
} from "@/lib/env";

export const metadata = { title: "Settings" };

interface CheckRow {
  group: "Core" | "AI" | "Integrations" | "Comms";
  label: string;
  ok: boolean;
  hint?: string;
  envHint?: string;
}

export default async function AdminSettingsPage() {
  const ctx = await requireSuperAdmin();

  const checks: CheckRow[] = [
    {
      group: "Core",
      label: "Supabase URL + anon key",
      ok: isSupabaseConfigured(),
      envHint: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY",
    },
    {
      group: "Core",
      label: "Service role key (server-only)",
      ok: Boolean(env.supabaseServiceRoleKey),
      envHint: "SUPABASE_SERVICE_ROLE_KEY",
      hint: "Required for super-admin elevation (seed_super_admin RPC).",
    },
    {
      group: "Core",
      label: "SUPER_ADMIN_EMAIL configured",
      ok: isSuperAdminConfigured(),
      envHint: "SUPER_ADMIN_EMAIL",
      hint: "Two-factor super-admin guard requires this matches the signed-in user.",
    },
    {
      group: "Core",
      label: "Stripe (secret + publishable keys)",
      ok: isStripeConfigured(),
      envHint: "STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
      hint: "Without Stripe, billing UI shows setup-required; no fake checkout.",
    },
    {
      group: "Core",
      label: "Stripe webhook secret",
      ok: Boolean(env.stripeWebhookSecret),
      envHint: "STRIPE_WEBHOOK_SECRET",
    },
    {
      group: "AI",
      label: "Platform AI provider key (Anthropic or OpenAI)",
      ok: isAIProviderConfigured(),
      envHint: "ANTHROPIC_API_KEY or OPENAI_API_KEY",
    },
    {
      group: "AI",
      label: "BYOK envelope encryption key",
      ok: isAiByokConfigured(),
      envHint: "WORKSPACE_AI_KEY_ENC (32 bytes, base64)",
      hint: 'Generate with: openssl rand -base64 32',
    },
    {
      group: "Integrations",
      label: "Google Workspace OAuth",
      ok: isGoogleOAuthConfigured(),
      envHint: "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET",
    },
    {
      group: "Integrations",
      label: "Microsoft 365 OAuth",
      ok: isMicrosoftOAuthConfigured(),
      envHint: "MS_CLIENT_ID, MS_CLIENT_SECRET",
    },
    {
      group: "Integrations",
      label: "Meta (Facebook/Instagram/WhatsApp) OAuth",
      ok: isMetaOAuthConfigured(),
      envHint: "META_APP_ID, META_APP_SECRET",
    },
    {
      group: "Integrations",
      label: "Slack OAuth",
      ok: isSlackOAuthConfigured(),
      envHint: "SLACK_CLIENT_ID, SLACK_CLIENT_SECRET",
    },
    {
      group: "Comms",
      label: "Resend (transactional email)",
      ok: isResendConfigured(),
      envHint: "RESEND_API_KEY, RESEND_FROM_EMAIL",
    },
    {
      group: "Comms",
      label: "Twilio (SMS)",
      ok: isTwilioConfigured(),
      envHint: "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER",
    },
  ];

  const groups: CheckRow["group"][] = ["Core", "AI", "Integrations", "Comms"];
  const okCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Settings"
        description="One-account super-admin profile + platform environment health. Read-only on this page — changes happen via .env / deployment config."
      />

      <section className="card p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
          <ShieldCheck className="h-4 w-4 text-brand-violet" />
          Super admin account
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
          <div>
            <div className="text-xs text-brand-muted">Signed in as</div>
            <div className="mt-0.5 font-medium text-brand-deep">
              {ctx.user.fullName ?? "(no name)"}
            </div>
            <div className="text-xs text-brand-muted">{ctx.user.email}</div>
          </div>
          <div>
            <div className="text-xs text-brand-muted">Expected SUPER_ADMIN_EMAIL</div>
            <div className="mt-0.5 font-mono text-xs text-brand-ink">
              {env.superAdminEmail || "(not set)"}
            </div>
            <div className="mt-1 text-xs text-brand-muted">
              The guard checks both this env value AND
              <code className="mx-1">profiles.is_super_admin = true</code>.
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
            <Plug2 className="h-4 w-4 text-brand-violet" />
            Platform environment
          </div>
          <Badge tone={okCount === totalCount ? "green" : "amber"}>
            {okCount} / {totalCount} configured
          </Badge>
        </div>

        {groups.map((g) => (
          <div key={g} className="mt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              {g}
            </h3>
            <ul className="mt-2 divide-y divide-brand-border">
              {checks
                .filter((c) => c.group === g)
                .map((c) => (
                  <li
                    key={c.label}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm">
                        {c.ok ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                        )}
                        <span className="font-medium text-brand-deep">
                          {c.label}
                        </span>
                      </div>
                      {c.hint ? (
                        <p className="ml-6 mt-0.5 text-xs text-brand-muted">
                          {c.hint}
                        </p>
                      ) : null}
                    </div>
                    <div className="ml-6 sm:ml-0 sm:text-right">
                      <Badge tone={c.ok ? "green" : "amber"}>
                        {c.ok ? "Configured" : "Missing"}
                      </Badge>
                      {c.envHint ? (
                        <div className="mt-1 font-mono text-[11px] text-brand-muted">
                          {c.envHint}
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
          <Sparkles className="h-4 w-4 text-brand-violet" />
          Related admin pages
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/admin/ai-providers"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 hover:border-brand-blue/40"
          >
            <div className="font-medium text-brand-deep">AI providers</div>
            <div className="text-xs text-brand-muted">
              Manage provider + model catalog
            </div>
          </Link>
          <Link
            href="/admin/platform-banners"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 hover:border-brand-blue/40"
          >
            <div className="font-medium text-brand-deep">Platform banners</div>
            <div className="text-xs text-brand-muted">
              System-wide banners (incidents, launches)
            </div>
          </Link>
          <Link
            href="/admin/feature-flags"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 hover:border-brand-blue/40"
          >
            <div className="font-medium text-brand-deep">Feature flags</div>
            <div className="text-xs text-brand-muted">
              Toggle modules on/off platform-wide
            </div>
          </Link>
          <Link
            href="/admin/audit"
            className="rounded-lg border border-brand-border bg-white px-3 py-2 hover:border-brand-blue/40"
          >
            <div className="font-medium text-brand-deep">Audit log</div>
            <div className="text-xs text-brand-muted">
              Platform-wide actions, filterable
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
