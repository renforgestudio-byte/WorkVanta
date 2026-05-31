"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toggleSopStepAction } from "@/app/actions/sops";

interface Props {
  instanceStepId: string;
  position: number;
  title: string;
  description: string | null;
  required: boolean;
  completed: boolean;
}

export function InstanceStepRow({
  instanceStepId,
  position,
  title,
  description,
  required,
  completed,
}: Props) {
  const [optimistic, setOptimistic] = useState(completed);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !optimistic;
    setOptimistic(next);
    setError(null);
    startTransition(async () => {
      const r = await toggleSopStepAction({
        instance_step_id: instanceStepId,
        completed: next,
      });
      if (r?.error) {
        setOptimistic(!next);
        setError(r.error);
      }
    });
  }

  return (
    <li
      className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
        optimistic
          ? "border-emerald-200 bg-emerald-50/40"
          : "border-brand-border bg-brand-surface"
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          optimistic
            ? "border-emerald-600 bg-emerald-600 text-white"
            : "border-brand-border bg-brand-surface text-transparent hover:border-brand-blue"
        }`}
        aria-label={optimistic ? "Mark incomplete" : "Mark complete"}
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin text-brand-muted" />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            className="h-3.5 w-3.5"
            aria-hidden
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
        )}
      </button>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span
            className={`text-sm font-medium ${
              optimistic ? "text-brand-muted line-through" : "text-brand-deep"
            }`}
          >
            {position + 1}. {title}
          </span>
          {required ? (
            <span className="text-[10px] uppercase tracking-wide text-amber-700">
              Required
            </span>
          ) : null}
        </div>
        {description ? (
          <p className="mt-1 text-xs text-brand-muted">{description}</p>
        ) : null}
        {error ? (
          <p className="mt-1 rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </li>
  );
}
