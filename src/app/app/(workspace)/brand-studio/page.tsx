import Link from "next/link";
import { Palette, Image as ImageIcon, ScanLine } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";
import { BrandScanDrawer } from "@/components/create/brand-scan-drawer";
import { isAIProviderConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getBrandProfile, listBrandAssets } from "@/lib/services";

export default async function BrandStudioPage() {
  const ctx = await requireWorkspaceContext();
  const aiReady = isAIProviderConfigured();
  const [profile, assets] = await Promise.all([
    getBrandProfile(ctx.workspace.id),
    listBrandAssets(ctx.workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Studio"
        subtitle="Your brand identity lives here — colors, voice, and assets."
        actions={
          <Link
            href="/app/brand-studio?create=brand-scan"
            className={
              aiReady
                ? "btn-primary h-9 px-4 text-sm"
                : "btn-secondary h-9 px-4 text-sm"
            }
          >
            <ScanLine className="h-4 w-4" />
            Scan brand
          </Link>
        }
      />

      {!aiReady ? (
        <SetupRequiredState
          title="Brand scanner is read-only until an AI provider is connected"
          description="Add ANTHROPIC_API_KEY (or OPENAI_API_KEY for future support) to enable automated brand extraction from your website."
          cta="See .env.example →"
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Brand profile"
            subtitle="Voice, tone, and visual identity."
          />
          <CardBody>
            {profile ? (
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Brand name" value={profile.brand_name} />
                <Field label="Tagline" value={profile.tagline} />
                <Field label="Voice" value={profile.voice} />
                <Field label="Tone" value={profile.tone} />
                <Field
                  label="Primary color"
                  value={
                    profile.primary_color ? (
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded"
                          style={{ background: profile.primary_color }}
                        />
                        {profile.primary_color}
                      </span>
                    ) : null
                  }
                />
                <Field
                  label="Last scanned"
                  value={
                    profile.last_scanned_at
                      ? new Date(profile.last_scanned_at).toLocaleString()
                      : "Never"
                  }
                />
              </dl>
            ) : (
              <EmptyState
                icon={<Palette className="h-5 w-5" />}
                title="No brand profile yet"
                description={
                  aiReady
                    ? "Scan your website to bootstrap your brand profile, or fill it in manually."
                    : "Add brand details manually, or scan your website once AI is connected."
                }
                action={
                  aiReady ? (
                    <Link
                      href="/app/brand-studio?create=brand-scan"
                      className="btn-primary"
                    >
                      Scan brand from URL
                    </Link>
                  ) : null
                }
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Brand assets" subtitle="Logos, marks, color tokens" />
          <CardBody>
            {assets.length === 0 ? (
              <EmptyState
                icon={<ImageIcon className="h-5 w-5" />}
                title="No assets yet"
                description="Upload your logo, mark, and brand visuals to power Creative Studio."
              />
            ) : (
              <ul className="space-y-2 text-sm">
                {assets.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between rounded-lg border border-brand-border px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-brand-deep">{a.name}</div>
                      <div className="text-xs text-brand-muted">
                        {a.asset_type}
                      </div>
                    </div>
                    {a.primary_logo ? (
                      <span className="pill bg-violet-100 text-violet-800">
                        Primary
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <BrandScanDrawer aiReady={aiReady} />
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-brand-ink">
        {value ?? <span className="text-brand-muted">—</span>}
      </dd>
    </div>
  );
}
