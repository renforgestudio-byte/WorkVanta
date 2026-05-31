"use client";

import { useState, useTransition } from "react";
import { AtSign, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { addComment, deleteComment } from "@/app/actions/comments";

export interface CommentItem {
  id: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  author_name: string | null;
  author_id: string;
}

export interface WorkspaceMember {
  id: string;
  name: string;
}

/**
 * Reusable comment thread for any entity (lead, deal, task, patient, etc.).
 * The composer supports @mentions via a member dropdown — picking a member
 * inserts "@Name" into the body and tracks their profile id so the server
 * action can fan out a mention + notification.
 */
export function CommentThread({
  entityType,
  entityId,
  members,
  initialComments,
  currentUserId,
  revalidatePath,
}: {
  entityType: string;
  entityId: string;
  members: WorkspaceMember[];
  initialComments: CommentItem[];
  currentUserId: string;
  revalidatePath?: string;
}) {
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [body, setBody] = useState("");
  const [mentioned, setMentioned] = useState<Set<string>>(new Set());
  const [showMentions, setShowMentions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function insertMention(member: WorkspaceMember) {
    setBody((b) => `${b}${b && !b.endsWith(" ") ? " " : ""}@${member.name} `);
    setMentioned((m) => new Set(m).add(member.id));
    setShowMentions(false);
  }

  function submit() {
    if (!body.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await addComment({
        entity_type: entityType,
        entity_id: entityId,
        body: body.trim(),
        mentioned_profile_ids: [...mentioned],
        revalidate_path: revalidatePath,
      });
      if (res.ok) {
        // Optimistically prepend; the server revalidate will reconcile.
        setComments((prev) => [
          {
            id: res.id ?? `tmp-${Date.now()}`,
            body: body.trim(),
            created_at: new Date().toISOString(),
            edited_at: null,
            author_name: "You",
            author_id: currentUserId,
          },
          ...prev,
        ]);
        setBody("");
        setMentioned(new Set());
      } else {
        setError(res.error ?? "Could not post comment");
      }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteComment({ id, revalidate_path: revalidatePath });
      if (res.ok) setComments((prev) => prev.filter((c) => c.id !== id));
      else setError(res.error ?? "Could not delete");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
        <MessageSquare className="h-4 w-4 text-brand-muted" />
        Comments
        <span className="text-xs font-normal text-brand-muted">
          ({comments.length})
        </span>
      </div>

      <div className="relative space-y-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Write a comment… use @ to mention a teammate"
          className="input min-h-[72px]"
        />
        <div className="flex items-center justify-between">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMentions((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-2 text-xs font-medium text-brand-ink hover:bg-brand-subtle"
            >
              <AtSign className="h-3.5 w-3.5" /> Mention
            </button>
            {showMentions ? (
              <div className="absolute bottom-full left-0 z-20 mb-1 max-h-56 w-56 overflow-y-auto rounded-lg border border-brand-border bg-brand-surface py-1 shadow-elevated">
                {members.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-brand-muted">
                    No teammates to mention.
                  </div>
                ) : (
                  members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => insertMention(m)}
                      className="block w-full px-3 py-1.5 text-left text-sm hover:bg-brand-subtle"
                    >
                      {m.name}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={pending || !body.trim()}
            className="btn-primary h-8 px-3 text-sm disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Comment
          </button>
        </div>
        {mentioned.size > 0 ? (
          <p className="text-xs text-brand-muted">
            Mentioning {mentioned.size} teammate{mentioned.size === 1 ? "" : "s"}
          </p>
        ) : null}
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
      </div>

      <ul className="space-y-3">
        {comments.map((c) => (
          <li key={c.id} className="rounded-xl border border-brand-border bg-brand-surface p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-brand-deep">
                {c.author_name ?? "Unknown"}
              </div>
              <div className="flex items-center gap-2">
                <time className="text-xs text-brand-muted">
                  {new Date(c.created_at).toLocaleString()}
                  {c.edited_at ? " (edited)" : ""}
                </time>
                {c.author_id === currentUserId ? (
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    aria-label="Delete comment"
                    className="text-brand-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
            <p className="mt-1 whitespace-pre-line text-sm text-brand-ink">
              {c.body}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
