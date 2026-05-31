"use client";

import { useState, useTransition } from "react";
import { Loader2, Lock, StickyNote, Trash2 } from "lucide-react";
import { addInternalNote, deleteInternalNote } from "@/app/actions/internal-notes";

export interface NoteItem {
  id: string;
  body: string;
  visibility: "team" | "admin" | "private";
  created_at: string;
  author_name: string | null;
  author_id: string;
}

/**
 * Internal notes box — team-only annotations never shown to clients. Distinct
 * from the public comment thread. Visibility can be team / admin / private.
 */
export function InternalNoteBox({
  entityType,
  entityId,
  initialNotes,
  currentUserId,
  revalidatePath,
}: {
  entityType: string;
  entityId: string;
  initialNotes: NoteItem[];
  currentUserId: string;
  revalidatePath?: string;
}) {
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"team" | "admin" | "private">("team");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (!body.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await addInternalNote({
        entity_type: entityType,
        entity_id: entityId,
        body: body.trim(),
        visibility,
        revalidate_path: revalidatePath,
      });
      if (res.ok) {
        setNotes((prev) => [
          {
            id: res.id ?? `tmp-${Date.now()}`,
            body: body.trim(),
            visibility,
            created_at: new Date().toISOString(),
            author_name: "You",
            author_id: currentUserId,
          },
          ...prev,
        ]);
        setBody("");
      } else {
        setError(res.error ?? "Could not save note");
      }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteInternalNote({ id, revalidate_path: revalidatePath });
      if (res.ok) setNotes((prev) => prev.filter((n) => n.id !== id));
    });
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <StickyNote className="h-4 w-4" />
        Internal notes
        <span className="text-xs font-normal text-amber-800">(team only)</span>
      </div>
      <div className="mt-2 space-y-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder="Add a private note for your team…"
          className="input min-h-[56px] bg-brand-surface"
        />
        <div className="flex items-center justify-between gap-2">
          <select
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value as "team" | "admin" | "private")
            }
            className="input h-8 w-auto text-xs"
          >
            <option value="team">Whole team</option>
            <option value="admin">Admins only</option>
            <option value="private">Only me</option>
          </select>
          <button
            type="button"
            onClick={submit}
            disabled={pending || !body.trim()}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-amber-600 px-3 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Add note
          </button>
        </div>
        {error ? <p className="text-xs text-red-700">{error}</p> : null}
      </div>
      <ul className="mt-3 space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="rounded-lg border border-amber-200 bg-brand-surface p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-brand-deep">
                {n.author_name ?? "Unknown"}
                {n.visibility !== "team" ? (
                  <span className="ml-1 inline-flex items-center gap-0.5 text-amber-700">
                    <Lock className="h-3 w-3" />
                    {n.visibility}
                  </span>
                ) : null}
              </span>
              <div className="flex items-center gap-2">
                <time className="text-xs text-brand-muted">
                  {new Date(n.created_at).toLocaleDateString()}
                </time>
                {n.author_id === currentUserId ? (
                  <button
                    type="button"
                    onClick={() => remove(n.id)}
                    aria-label="Delete note"
                    className="text-brand-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
            <p className="mt-1 whitespace-pre-line text-sm text-brand-ink">{n.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
