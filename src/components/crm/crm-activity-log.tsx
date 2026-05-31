"use client";

import { useState, useTransition } from "react";
import {
  CalendarClock,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  StickyNote,
} from "lucide-react";
import { logCrmActivity } from "@/app/actions/crm-activities";

export interface CrmActivity {
  id: string;
  activity_type: string;
  subject: string;
  body: string | null;
  outcome: string | null;
  occurred_at: string;
  actor_name: string | null;
}

const TYPES = [
  { value: "call", label: "Call", icon: Phone },
  { value: "email", label: "Email", icon: Mail },
  { value: "meeting", label: "Meeting", icon: CalendarClock },
  { value: "sms", label: "SMS", icon: MessageSquare },
  { value: "note", label: "Note", icon: StickyNote },
  { value: "other", label: "Other", icon: Plus },
];

function iconFor(type: string) {
  return TYPES.find((t) => t.value === type)?.icon ?? Plus;
}

/**
 * Per-record CRM activity log: a "log activity" form + a chronological list of
 * structured touchpoints (calls/emails/meetings). Used on every CRM detail
 * page. Distinct from the free-text CommentThread and team-only InternalNoteBox.
 */
export function CrmActivityLog({
  entityType,
  entityId,
  initialActivities,
  revalidatePath,
}: {
  entityType: string;
  entityId: string;
  initialActivities: CrmActivity[];
  revalidatePath: string;
}) {
  const [activities, setActivities] = useState<CrmActivity[]>(initialActivities);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("call");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [outcome, setOutcome] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (!subject.trim()) return;
    setError(null);
    const fd = new FormData();
    fd.set("entity_type", entityType);
    fd.set("entity_id", entityId);
    fd.set("activity_type", type);
    fd.set("subject", subject.trim());
    fd.set("body", body);
    fd.set("outcome", outcome);
    fd.set("revalidate_path", revalidatePath);
    startTransition(async () => {
      const res = await logCrmActivity(fd);
      if (res.ok) {
        setActivities((prev) => [
          {
            id: res.id ?? `tmp-${Date.now()}`,
            activity_type: type,
            subject: subject.trim(),
            body: body || null,
            outcome: outcome || null,
            occurred_at: new Date().toISOString(),
            actor_name: "You",
          },
          ...prev,
        ]);
        setSubject("");
        setBody("");
        setOutcome("");
        setOpen(false);
      } else {
        setError(res.error ?? "Could not log activity");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-brand-deep">Activity</h3>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-2.5 text-xs font-medium text-brand-ink hover:bg-brand-subtle"
        >
          <Plus className="h-3.5 w-3.5" /> Log activity
        </button>
      </div>

      {open ? (
        <div className="space-y-2 rounded-xl border border-brand-border bg-brand-subtle p-3">
          <div className="flex flex-wrap gap-1">
            {TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    type === t.value
                      ? "bg-brand-violet text-white"
                      : "bg-brand-surface text-brand-ink hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g. Left voicemail, Sent proposal)"
            className="input"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            placeholder="Details (optional)"
            className="input min-h-[52px]"
          />
          <input
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            placeholder="Outcome (optional, e.g. Interested, No answer)"
            className="input"
          />
          {error ? <p className="text-xs text-red-600">{error}</p> : null}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={submit}
              disabled={pending || !subject.trim()}
              className="btn-primary h-8 px-3 text-sm disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Log
            </button>
          </div>
        </div>
      ) : null}

      {activities.length === 0 ? (
        <p className="py-4 text-center text-sm text-brand-muted">
          No activity logged yet.
        </p>
      ) : (
        <ol className="space-y-3">
          {activities.map((a) => {
            const Icon = iconFor(a.activity_type);
            return (
              <li key={a.id} className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-brand-deep">{a.subject}</p>
                  {a.body ? (
                    <p className="text-sm text-brand-muted">{a.body}</p>
                  ) : null}
                  <p className="text-xs text-brand-muted">
                    {a.actor_name ?? "Someone"} ·{" "}
                    {new Date(a.occurred_at).toLocaleString()}
                    {a.outcome ? ` · ${a.outcome}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
