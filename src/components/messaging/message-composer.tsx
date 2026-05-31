"use client";

import { useState, useTransition } from "react";
import { Loader2, Send, StickyNote } from "lucide-react";
import { sendMessage } from "@/app/actions/messaging";

/**
 * Thread composer. Toggle between sending a message (outbound) and adding an
 * internal note. For external channels the server queues the message and
 * surfaces an honest "queued — provider not connected" status rather than
 * faking delivery.
 */
export function MessageComposer({
  threadId,
  channelType,
}: {
  threadId: string;
  channelType: string;
}) {
  const [body, setBody] = useState("");
  const [asNote, setAsNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const external = channelType !== "internal";

  function submit() {
    if (!body.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await sendMessage({ thread_id: threadId, body: body.trim(), as_note: asNote });
      if (res.ok) setBody("");
      else setError(res.error ?? "Could not send");
    });
  }

  return (
    <div className="border-t border-brand-border p-3">
      {external && !asNote ? (
        <p className="mb-2 text-[11px] text-amber-700">
          This is an external channel. Without a connected provider, your message
          is queued (not delivered). Connect the channel in Integrations to send.
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAsNote((v) => !v)}
          className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium ${
            asNote
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-subtle"
          }`}
          title="Toggle internal note"
        >
          <StickyNote className="h-3.5 w-3.5" />
          {asNote ? "Note" : "Reply"}
        </button>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder={asNote ? "Add an internal note (team-only)…" : "Type a message…"}
          className="input max-h-32 min-h-[40px] flex-1 resize-none"
          disabled={pending}
        />
        <button
          type="button"
          onClick={submit}
          disabled={pending || !body.trim()}
          className="btn-primary h-10 w-10 shrink-0 justify-center p-0 disabled:opacity-50"
          aria-label="Send"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
