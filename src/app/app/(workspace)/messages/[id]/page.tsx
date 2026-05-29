import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { MessageComposer } from "@/components/messaging/message-composer";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getThreadWithMessages } from "@/lib/services/verticals";

export const metadata = { title: "Conversation" };

interface MessageRow {
  id: string;
  direction: string;
  message_type: string;
  body_text: string | null;
  status: string;
  sender_name: string | null;
  sent_at: string;
}

export default async function MessageThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const data = await getThreadWithMessages(ctx.workspace.id, id);
  if (!data) notFound();
  const thread = data.thread as { id: string; channel_type: string; subject: string | null; status: string };
  const messages = data.messages as MessageRow[];

  return (
    <div className="space-y-4">
      <Link href="/app/inbox" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to inbox
      </Link>
      <PageHeader
        title={thread.subject ?? "(no subject)"}
        actions={
          <>
            <Badge tone="slate">{thread.channel_type.replace(/_/g, " ")}</Badge>
            <StatusBadge status={thread.status} />
          </>
        }
      />

      <div className="flex h-[calc(100vh-260px)] min-h-[400px] flex-col rounded-2xl border border-brand-border bg-white">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="py-8 text-center text-sm text-brand-muted">No messages yet.</p>
          ) : (
            messages.map((m) => {
              const isNote = m.message_type === "note" || m.direction === "internal";
              const isOutbound = m.direction === "outbound";
              return (
                <div key={m.id} className={isOutbound ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      isNote
                        ? "border border-amber-200 bg-amber-50 text-amber-900"
                        : isOutbound
                          ? "bg-brand-blue text-white"
                          : "border border-brand-border bg-slate-50 text-brand-ink"
                    }`}
                  >
                    {isNote ? <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide">Internal note</div> : null}
                    <p className="whitespace-pre-line">{m.body_text}</p>
                    <p className={`mt-1 text-[11px] ${isOutbound && !isNote ? "text-white/70" : "text-brand-muted"}`}>
                      {m.sender_name ?? "—"} · {new Date(m.sent_at).toLocaleString()}
                      {m.status === "queued" ? " · queued" : m.status === "failed" ? " · failed" : ""}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <MessageComposer threadId={thread.id} channelType={thread.channel_type} />
      </div>
    </div>
  );
}
