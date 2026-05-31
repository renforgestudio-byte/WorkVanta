import Link from "next/link";
import {
  ArrowUpRight,
  AtSign,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";
import { InsightPanel, BreakdownRow } from "@/components/ui/insight-panel";
import { NewMessageDrawer } from "@/components/messaging/new-message-drawer";
import {
  isGoogleOAuthConfigured,
  isMetaOAuthConfigured,
  isMicrosoftOAuthConfigured,
  isTwilioConfigured,
} from "@/lib/env";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listInboxThreads } from "@/lib/services";

type MessagesView =
  | "inbox"
  | "team"
  | "clients"
  | "leads"
  | "email"
  | "meta"
  | "whatsapp";

type Thread = {
  id: string;
  channel_type: string;
  subject: string | null;
  status: string;
  priority: string;
  is_read: boolean;
  last_message_at: string | null;
  last_message_preview: string | null;
  unread_count: number;
  assigned_to: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
};

const VIEW_CONFIG: Record<
  MessagesView,
  { title: string; subtitle: string; empty: string; icon: typeof Inbox }
> = {
  inbox: {
    title: "Messages",
    subtitle: "Unified inbox across internal, email, Meta, and WhatsApp channels.",
    empty: "Connect a channel or create an internal thread to start the inbox.",
    icon: Inbox,
  },
  team: {
    title: "Team messages",
    subtitle: "Internal threads and team-only notes for this workspace.",
    empty: "Internal team threads will appear here.",
    icon: Users,
  },
  clients: {
    title: "Client conversations",
    subtitle: "Threads linked to client, contact, or company records.",
    empty: "Client-linked conversations will appear once threads are associated with CRM records.",
    icon: MessageSquare,
  },
  leads: {
    title: "Lead conversations",
    subtitle: "Threads attached to lead records.",
    empty: "Lead-linked conversations will appear once a lead has a related thread.",
    icon: AtSign,
  },
  email: {
    title: "Email inbox",
    subtitle: "Gmail, Microsoft 365, and provider email threads.",
    empty: "Email conversations will appear once an email provider is configured and authorized.",
    icon: Mail,
  },
  meta: {
    title: "Meta inbox",
    subtitle: "Facebook Messenger and Instagram DM conversations.",
    empty: "Meta conversations will appear after the Meta channel is configured.",
    icon: MessageCircle,
  },
  whatsapp: {
    title: "WhatsApp inbox",
    subtitle: "WhatsApp Business conversations.",
    empty: "WhatsApp conversations will appear after a WhatsApp provider is configured.",
    icon: MessageCircle,
  },
};

const NAV: Array<{ href: string; view: MessagesView; label: string }> = [
  { href: "/app/messages/inbox", view: "inbox", label: "Inbox" },
  { href: "/app/messages/team", view: "team", label: "Team" },
  { href: "/app/messages/clients", view: "clients", label: "Clients" },
  { href: "/app/messages/leads", view: "leads", label: "Leads" },
  { href: "/app/messages/email", view: "email", label: "Email" },
  { href: "/app/messages/meta", view: "meta", label: "Meta" },
  { href: "/app/messages/whatsapp", view: "whatsapp", label: "WhatsApp" },
];

const EMAIL_CHANNELS = new Set(["email", "email_gmail", "email_outlook"]);
const META_CHANNELS = new Set(["facebook_messenger", "instagram_dm"]);

export async function MessagesWorkspace({ view }: { view: MessagesView }) {
  const ctx = await requireWorkspaceContext();
  const rows = (await listInboxThreads(ctx.workspace.id)) as Thread[];
  const filtered = filterThreads(rows, view);
  const unread = filtered.reduce((sum, row) => sum + row.unread_count, 0);
  const active = filtered.filter((row) => row.status === "open").length;
  const config = VIEW_CONFIG[view];
  const EmptyIcon = config.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shared inbox"
        title={config.title}
        subtitle={config.subtitle}
        meta={
          <>
            <span className="pill bg-brand-surface text-brand-muted ring-1 ring-brand-border">
              {formatNumber(filtered.length)} threads
            </span>
            <span className="pill bg-blue-50 text-brand-blue">
              {formatNumber(unread)} unread
            </span>
          </>
        }
        actions={
          <>
            <Link href="/app/messages/settings" className="btn-secondary h-9 px-3">
              <Settings className="h-4 w-4" />
              Settings
            </Link>
            <Link href="?create=message" className="btn-primary h-9 px-3">
              <Plus className="h-4 w-4" />
              New message
            </Link>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
        <aside className="card overflow-hidden">
          <div className="border-b border-brand-border bg-brand-subtle/70 px-4 py-3">
            <h2 className="text-sm font-semibold text-brand-deep">Channels</h2>
          </div>
          <nav className="space-y-1 p-2" aria-label="Message views">
            {NAV.map((item) => {
              const count = filterThreads(rows, item.view).length;
              const current = item.view === view;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={
                    current
                      ? "flex items-center justify-between rounded-lg bg-brand-blue px-3 py-2 text-sm font-medium text-white"
                      : "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-brand-ink hover:bg-brand-subtle"
                  }
                >
                  <span>{item.label}</span>
                  <span
                    className={
                      current
                        ? "text-xs text-white/80"
                        : "text-xs text-brand-muted"
                    }
                  >
                    {count}
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <section className="card min-h-[580px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-brand-border bg-brand-surface px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-brand-deep">
                Threads
              </h2>
              <p className="text-sm text-brand-muted">
                {formatNumber(active)} open · {formatNumber(unread)} unread
              </p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<EmptyIcon className="h-5 w-5" />}
                title="No conversations yet"
                description={config.empty}
                action={
                  <Link href="?create=message" className="btn-primary">
                    Create internal thread
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-brand-border">
              {filtered.map((thread) => (
                <ThreadRow key={thread.id} thread={thread} />
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <InsightPanel title="Inbox health">
            <BreakdownRow
              label="Open"
              value={formatNumber(active)}
              swatch="#2563EB"
              percent={filtered.length > 0 ? (active / filtered.length) * 100 : 0}
            />
            <BreakdownRow
              label="Unread"
              value={formatNumber(unread)}
              swatch="#5B2BFF"
            />
            <BreakdownRow
              label="Archived"
              value={formatNumber(
                filtered.filter((row) => row.status === "archived").length
              )}
              swatch="#64748B"
            />
          </InsightPanel>

          <ProviderStateSummary />
        </aside>
      </div>

      <NewMessageDrawer />
    </div>
  );
}

export function MessagesSettingsPanel() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shared inbox"
        title="Message settings"
        subtitle="Provider readiness and honest channel states. No channel is shown as connected unless the backend has a real connection."
        actions={
          <Link href="/app/messages" className="btn-secondary h-9 px-3">
            Back to messages
          </Link>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ProviderStateCard
          label="Google Workspace"
          ready={isGoogleOAuthConfigured()}
          readyText="Needs OAuth authorization"
          missingText="Server OAuth credentials missing"
          href="/app/settings/integrations/google-workspace"
        />
        <ProviderStateCard
          label="Microsoft 365"
          ready={isMicrosoftOAuthConfigured()}
          readyText="Needs OAuth authorization"
          missingText="Server OAuth credentials missing"
          href="/app/settings/integrations/microsoft-365"
        />
        <ProviderStateCard
          label="Meta Business"
          ready={isMetaOAuthConfigured()}
          readyText="Needs channel authorization"
          missingText="Meta app credentials missing"
          href="/app/settings/integrations/meta-business"
        />
        <ProviderStateCard
          label="Twilio"
          ready={isTwilioConfigured()}
          readyText="Needs channel authorization"
          missingText="Twilio credentials missing"
          href="/app/integrations"
        />
      </div>
      <SetupRequiredState
        title="Delivery callbacks are provider-specific"
        description="Outbound messages remain queued for external channels until the corresponding provider send path and webhook callbacks are configured."
      />
    </div>
  );
}

function ThreadRow({ thread }: { thread: Thread }) {
  const Icon = iconForChannel(thread.channel_type);
  return (
    <li>
      <Link
        href={`/app/messages/${thread.id}`}
        className="grid gap-3 px-5 py-4 text-sm transition hover:bg-brand-subtle md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand-blue">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="truncate font-semibold text-brand-deep">
                {thread.subject ?? "(no subject)"}
              </span>
              {thread.priority !== "normal" ? (
                <Badge tone={thread.priority === "urgent" ? "red" : "amber"}>
                  {thread.priority}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-brand-muted">
              {thread.last_message_preview ?? "No preview available"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Badge tone="slate">{thread.channel_type.replace(/_/g, " ")}</Badge>
          {thread.unread_count > 0 ? (
            <Badge tone="violet">{thread.unread_count} unread</Badge>
          ) : null}
          <StatusBadge status={thread.status} />
          <span className="text-xs text-brand-muted">
            {thread.last_message_at
              ? new Date(thread.last_message_at).toLocaleDateString()
              : "No activity"}
          </span>
        </div>
      </Link>
    </li>
  );
}

function ProviderStateSummary() {
  return (
    <div className="space-y-3">
      <ProviderStateCard
        label="Email"
        ready={isGoogleOAuthConfigured() || isMicrosoftOAuthConfigured()}
        readyText="OAuth credentials present"
        missingText="Google or Microsoft OAuth credentials missing"
        href="/app/messages/settings"
      />
      <ProviderStateCard
        label="Meta"
        ready={isMetaOAuthConfigured()}
        readyText="Meta app credentials present"
        missingText="Meta app credentials missing"
        href="/app/messages/settings"
      />
      <ProviderStateCard
        label="WhatsApp / SMS"
        ready={isTwilioConfigured()}
        readyText="Twilio credentials present"
        missingText="Twilio credentials missing"
        href="/app/messages/settings"
      />
    </div>
  );
}

function ProviderStateCard({
  label,
  ready,
  readyText,
  missingText,
  href,
}: {
  label: string;
  ready: boolean;
  readyText: string;
  missingText: string;
  href: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-brand-deep">{label}</div>
          <div className="mt-1 text-xs text-brand-muted">
            {ready ? readyText : missingText}
          </div>
        </div>
        <Badge tone={ready ? "amber" : "slate"}>
          {ready ? "needs_config" : "not_connected"}
        </Badge>
      </div>
      <Link
        href={href}
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue"
      >
        Manage <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function filterThreads(rows: Thread[], view: MessagesView) {
  if (view === "inbox") return rows;
  if (view === "team") {
    return rows.filter((row) => row.channel_type === "internal");
  }
  if (view === "clients") {
    return rows.filter((row) =>
      ["client", "contact", "company"].includes(row.related_entity_type ?? "")
    );
  }
  if (view === "leads") {
    return rows.filter((row) => row.related_entity_type === "lead");
  }
  if (view === "email") {
    return rows.filter((row) => EMAIL_CHANNELS.has(row.channel_type));
  }
  if (view === "meta") {
    return rows.filter((row) => META_CHANNELS.has(row.channel_type));
  }
  return rows.filter((row) => row.channel_type === "whatsapp");
}

function iconForChannel(channel: string) {
  if (EMAIL_CHANNELS.has(channel)) return Mail;
  if (META_CHANNELS.has(channel) || channel === "whatsapp") {
    return MessageCircle;
  }
  return MessageSquare;
}
