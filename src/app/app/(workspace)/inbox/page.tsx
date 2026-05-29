import Link from "next/link";
import { Inbox, Mail, MessageSquare, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import {
  isGoogleOAuthConfigured,
  isMetaOAuthConfigured,
} from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listInboxThreads } from "@/lib/services";

type Thread = {
  id: string;
  channel_type: string;
  subject: string | null;
  status: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  unread_count: number;
};

const CHANNEL_ICONS: Record<string, typeof Mail> = {
  email_gmail: Mail,
  email_outlook: Mail,
  email: Mail,
  facebook_messenger: MessageCircle,
  instagram_dm: MessageCircle,
  whatsapp: MessageCircle,
  website_chat: MessageSquare,
  internal: MessageSquare,
  secure_healthcare: MessageSquare,
  system_notification: MessageSquare,
};

export default async function InboxPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listInboxThreads(ctx.workspace.id)) as Thread[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inbox"
        subtitle="Unified inbox across email, SMS, and messaging channels."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {!isGoogleOAuthConfigured() ? (
          <SetupRequiredState
            title="Gmail not connected"
            description="OAuth credentials missing for Google Workspace."
            cta="Open Integrations"
          />
        ) : (
          <ChannelCard
            icon={<Mail className="h-5 w-5" />}
            label="Gmail"
            status="Configured · awaiting OAuth"
          />
        )}
        {!isMetaOAuthConfigured() ? (
          <SetupRequiredState
            title="Meta channels not connected"
            description="WhatsApp Business + Instagram require Meta app credentials."
            cta="Open Integrations"
          />
        ) : (
          <ChannelCard
            icon={<MessageCircle className="h-5 w-5" />}
            label="Meta channels"
            status="Configured · awaiting OAuth"
          />
        )}
        <SetupRequiredState
          title="SMS provider not connected"
          description="Connect Twilio to send and receive SMS messages."
          cta="Open Integrations"
        />
      </div>

      <Card>
        <CardHeader title="Threads" subtitle={`${rows.length} conversation${rows.length === 1 ? "" : "s"}`} />
        <CardBody>
          {rows.length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-5 w-5" />}
              title="No conversations yet"
              description="Connect a channel and incoming messages will land here."
            />
          ) : (
            <ul className="divide-y divide-brand-border">
              {rows.map((t) => {
                const Icon = CHANNEL_ICONS[t.channel_type] ?? Mail;
                return (
                  <li key={t.id}>
                    <Link
                      href={`/app/messages/${t.id}`}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 text-sm transition-colors hover:bg-slate-50"
                    >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-brand-blue" />
                      <div>
                        <div className="font-medium text-brand-deep">
                          {t.subject ?? "(no subject)"}
                        </div>
                        <div className="text-xs text-brand-muted">
                          {t.last_message_preview ?? "No preview"}{" "}
                          · <Badge tone="slate">{t.channel_type}</Badge>
                          {t.unread_count > 0 ? (
                            <>
                              {" · "}
                              <Badge tone="violet">{t.unread_count} unread</Badge>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-brand-muted">
                      <span>
                        {t.last_message_at
                          ? new Date(t.last_message_at).toLocaleString()
                          : "—"}
                      </span>
                      <StatusBadge status={t.status} />
                    </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function ChannelCard({
  icon,
  label,
  status,
}: {
  icon: React.ReactNode;
  label: string;
  status: string;
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
        {icon}
      </div>
      <div>
        <div className="text-sm font-semibold text-brand-deep">{label}</div>
        <div className="text-xs text-brand-muted">{status}</div>
      </div>
      <Link href="/app/integrations" className="ml-auto text-xs font-medium text-brand-blue">
        Manage
      </Link>
    </div>
  );
}
