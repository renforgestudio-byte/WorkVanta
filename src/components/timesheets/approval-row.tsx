"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  approveTimesheetAction,
  rejectTimesheetAction,
} from "@/app/actions/timesheets";

interface Props {
  entry: {
    id: string;
    date: string;
    hours: number;
    billable: boolean;
    project: string | null;
    description: string | null;
    profile: {
      full_name: string | null;
      avatar_url: string | null;
      email: string;
    };
  };
  canApprove: boolean;
}

export function ApprovalRow({ entry, canApprove }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function approve() {
    setError(null);
    startTransition(async () => {
      const r = await approveTimesheetAction({ entry_id: entry.id });
      if (r?.error) setError(r.error);
    });
  }
  function reject() {
    if (!confirm("Reject this time entry? It will be deleted.")) return;
    setError(null);
    startTransition(async () => {
      const r = await rejectTimesheetAction({ entry_id: entry.id });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <tr>
      <td>
        <div className="flex items-center gap-2">
          <Avatar
            name={entry.profile.full_name ?? entry.profile.email}
            src={entry.profile.avatar_url}
            size="xs"
          />
          <span>{entry.profile.full_name ?? entry.profile.email}</span>
        </div>
      </td>
      <td>{new Date(entry.date).toLocaleDateString()}</td>
      <td>{entry.project ?? "—"}</td>
      <td className="text-right">{Number(entry.hours).toFixed(2)}</td>
      <td>
        <Badge tone={entry.billable ? "green" : "slate"}>
          {entry.billable ? "Billable" : "Non-billable"}
        </Badge>
      </td>
      <td>
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={approve}
            disabled={!canApprove || pending}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border px-2 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            {pending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Check className="h-3 w-3" />
            )}
            Approve
          </button>
          <button
            type="button"
            onClick={reject}
            disabled={!canApprove || pending}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-red-600 hover:bg-red-50 disabled:opacity-50"
            aria-label="Reject"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
        {error ? (
          <p className="mt-1 rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
            {error}
          </p>
        ) : null}
      </td>
    </tr>
  );
}
