import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Megaphone } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  scheduled_at: string | null;
  launched_at: string | null;
  metrics: Record<string, number> | null;
  created_at: string;
};

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("campaigns")
    .select("id,name,channel,status,scheduled_at,launched_at,metrics,created_at")
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!data) notFound();
  const campaign = data as Campaign;
  const metrics = Object.entries(campaign.metrics ?? {});

  return (
    <div className="space-y-6">
      <Link
        href="/app/campaigns"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to campaigns
      </Link>
      <PageHeader
        eyebrow="Campaign"
        title={campaign.name}
        subtitle="Campaign detail uses stored campaign records and provider metrics only."
        meta={
          <>
            <Badge tone="violet">{campaign.channel}</Badge>
            <StatusBadge status={campaign.status} />
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Timeline" />
          <CardBody>
            <dl className="grid gap-4 sm:grid-cols-3">
              <Stat
                label="Created"
                value={new Date(campaign.created_at).toLocaleString()}
              />
              <Stat
                label="Scheduled"
                value={
                  campaign.scheduled_at
                    ? new Date(campaign.scheduled_at).toLocaleString()
                    : "Not scheduled"
                }
              />
              <Stat
                label="Launched"
                value={
                  campaign.launched_at
                    ? new Date(campaign.launched_at).toLocaleString()
                    : "Not launched"
                }
              />
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-brand-blue" />
                Delivery
              </span>
            }
          />
          <CardBody>
            <p className="text-sm text-brand-muted">
              Delivery/read metrics appear only after a real provider records
              them in the campaign metrics payload.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Provider metrics" />
        <CardBody>
          {metrics.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="No provider metrics yet"
              description="Metrics will appear here after the connected provider returns real send, delivery, or engagement data."
            />
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map(([key, value]) => (
                <Stat key={key} label={key.replace(/_/g, " ")} value={value} />
              ))}
            </dl>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-brand-border bg-slate-50 px-3 py-2">
      <dt className="text-xs font-medium uppercase tracking-wide text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold text-brand-deep">{value}</dd>
    </div>
  );
}
