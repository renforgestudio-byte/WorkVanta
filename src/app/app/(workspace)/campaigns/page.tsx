import Link from "next/link";
import { Mail, MessageSquare, Megaphone } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { isResendConfigured, isTwilioConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCampaigns } from "@/lib/services";
import { CampaignDrawer } from "@/components/create/campaign-drawer";

type Row = {
  id: string;
  name: string;
  channel: string;
  status: string;
  scheduled_at: string | null;
  launched_at: string | null;
  metrics: Record<string, number> | null;
  created_at: string;
};

export default async function CampaignsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCampaigns(ctx.workspace.id)) as Row[];
  const emailReady = isResendConfigured();
  const smsReady = isTwilioConfigured();

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Campaign",
      cell: (r) => <span className="font-medium text-brand-deep">{r.name}</span>,
    },
    {
      key: "channel",
      header: "Channel",
      cell: (r) => <Badge tone="violet">{r.channel}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "scheduled",
      header: "Scheduled",
      cell: (r) =>
        r.scheduled_at
          ? new Date(r.scheduled_at).toLocaleString()
          : "—",
    },
    {
      key: "launched",
      header: "Launched",
      cell: (r) =>
        r.launched_at ? new Date(r.launched_at).toLocaleDateString() : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        subtitle="Multi-channel campaigns across email, SMS, and ads."
        actions={
          <Link
            href="/app/campaigns?create=campaign"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Campaign
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ChannelCard
          label="Email — Resend"
          icon={<Mail className="h-5 w-5" />}
          ready={emailReady}
          ctaHref="/app/integrations"
        />
        <ChannelCard
          label="SMS — Twilio"
          icon={<MessageSquare className="h-5 w-5" />}
          ready={smsReady}
          ctaHref="/app/integrations"
        />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<Megaphone className="h-5 w-5" />}
            title="No campaigns yet"
            description="Plan and execute multi-channel campaigns with audience targeting."
            action={
              <Link
                href="/app/campaigns?create=campaign"
                className="btn-primary"
              >
                Create campaign
              </Link>
            }
          />
        }
      />
      <CampaignDrawer />
    </div>
  );
}

function ChannelCard({
  label,
  icon,
  ready,
  ctaHref,
}: {
  label: string;
  icon: React.ReactNode;
  ready: boolean;
  ctaHref: string;
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div
        className={
          ready
            ? "flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"
            : "flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700"
        }
      >
        {icon}
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold text-brand-deep">{label}</div>
        <div className="text-xs text-brand-muted">
          {ready ? "Connected — ready to send" : "Requires setup"}
        </div>
      </div>
      <Link href={ctaHref} className="text-sm font-medium text-brand-blue">
        Manage
      </Link>
    </div>
  );
}
