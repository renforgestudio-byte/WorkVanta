"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import {
  approveTimesheetAction,
  rejectTimesheetAction,
} from "@/app/actions/timesheets";

interface Props {
  entryId: string;
  canApprove: boolean;
}

/**
 * Approve / reject button group for a single timesheet entry.
 * Reusable cell — drop into any DataTable actions column.
 */
export function ApprovalActions({ entryId, canApprove }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function approve() {
    setError(null);
    startTransition(async () => {
      const r = await approveTimesheetAction({ entry_id: entryId });
      if (r?.error) setError(r.error);
    });
  }
  function reject() {
    if (!confirm("Reject this time entry? It will be deleted.")) return;
    setError(null);
    startTransition(async () => {
      const r = await rejectTimesheetAction({ entry_id: entryId });
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={approve}
          disabled={!canApprove || pending}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border px-2 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
          aria-label="Reject"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
