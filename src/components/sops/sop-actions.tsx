"use client";

import { useState, useTransition } from "react";
import { Loader2, Play, Trash2, Send } from "lucide-react";
import {
  publishSopAction,
  removeSopStepAction,
  startSopInstanceAction,
} from "@/app/actions/sops";

export function PublishSopButton({
  sopId,
  isPublished,
}: {
  sopId: string;
  isPublished: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function go() {
    setError(null);
    startTransition(async () => {
      const r = await publishSopAction(sopId);
      if (r?.error) setError(r.error);
    });
  }
  if (isPublished) {
    return (
      <span className="text-xs text-emerald-700">
        Published — visible to the workspace
      </span>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={go}
        disabled={pending}
        className="btn-secondary h-8 px-3 text-xs"
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Send className="h-3 w-3" />
        )}
        Publish
      </button>
      {error ? (
        <span className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function StartInstanceButton({ sopId }: { sopId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function go() {
    setError(null);
    startTransition(async () => {
      const r = await startSopInstanceAction({ sop_id: sopId });
      if (r?.error) setError(r.error);
    });
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={go}
        disabled={pending}
        className="btn-primary h-9 px-3 text-sm"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-4 w-4" />
        )}
        Run SOP
      </button>
      {error ? (
        <span className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function RemoveStepButton({ stepId }: { stepId: string }) {
  const [pending, startTransition] = useTransition();
  function go() {
    if (!confirm("Remove this step?")) return;
    startTransition(async () => {
      await removeSopStepAction(stepId);
    });
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={pending}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-brand-border text-red-600 hover:bg-red-50 disabled:opacity-50"
      aria-label="Remove step"
    >
      {pending ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Trash2 className="h-3 w-3" />
      )}
    </button>
  );
}
