"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { switchWorkspaceAction } from "@/app/actions/workspace";
import type { Workspace } from "@/lib/supabase/types";

interface Props {
  workspaces: Workspace[];
  activeWorkspaceId: string;
}

export function WorkspaceSwitcher({ workspaces, activeWorkspaceId }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const active = workspaces.find((w) => w.id === activeWorkspaceId);

  function pick(id: string) {
    if (id === activeWorkspaceId) {
      setOpen(false);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await switchWorkspaceAction({ workspace_id: id });
      if (res?.error) {
        setError(res.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 rounded-lg bg-white/5 px-3 py-2.5 text-left ring-1 ring-white/10 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-blue to-brand-violet text-xs font-semibold text-white">
          {active?.name?.[0]?.toUpperCase() ?? "W"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-white">
            {active?.name ?? "No workspace"}
          </div>
          <div className="truncate text-[11px] text-sidebar-muted">
            {active
              ? active.industry.replace(/_/g, " ")
              : "Sign in to continue"}
          </div>
        </div>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin text-sidebar-muted" />
        ) : (
          <ChevronsUpDown className="h-4 w-4 text-sidebar-muted" />
        )}
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto rounded-lg bg-brand-surface p-1 text-brand-ink shadow-elevated ring-1 ring-black/10"
        >
          {workspaces.length === 0 ? (
            <p className="px-3 py-2 text-xs text-brand-muted">
              No workspaces yet.
            </p>
          ) : (
            workspaces.map((w) => (
              <button
                key={w.id}
                type="button"
                role="option"
                aria-selected={w.id === activeWorkspaceId}
                onClick={() => pick(w.id)}
                disabled={pending}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:bg-brand-subtle focus:outline-none focus:ring-2 focus:ring-brand-blue/20 disabled:opacity-50"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-brand-blue to-brand-violet text-[10px] font-semibold text-white">
                    {w.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-brand-deep">
                      {w.name}
                    </div>
                    <div className="text-[11px] text-brand-muted">
                      {w.industry.replace(/_/g, " ")}
                    </div>
                  </div>
                </div>
                {w.id === activeWorkspaceId ? (
                  <Check className="h-4 w-4 text-brand-violet" />
                ) : null}
              </button>
            ))
          )}
          <div className="my-1 border-t border-brand-border" />
          <Link
            href="/app/onboarding"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-brand-blue hover:bg-brand-subtle focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
          >
            <Plus className="h-4 w-4" />
            Create another workspace
          </Link>
        </div>
      ) : null}

      {error ? (
        <p
          className="mt-1 rounded-md bg-red-50 px-2 py-1 text-xs text-red-700"
          aria-live="polite"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
