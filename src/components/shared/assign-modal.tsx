"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, User2, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface AssignableMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role?: string;
}

interface AssignModalProps {
  open: boolean;
  onClose: () => void;
  members: AssignableMember[];
  currentAssigneeId?: string | null;
  onAssign: (memberId: string | null) => void;
  title?: string;
  allowUnassign?: boolean;
}

export function AssignModal({
  open,
  onClose,
  members,
  currentAssigneeId,
  onAssign,
  title = "Assign to",
  allowUnassign = true,
}: AssignModalProps) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.role ?? "").toLowerCase().includes(q)
    );
  }, [members, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setTimeout(() => searchRef.current?.focus(), 50);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function select(id: string | null) {
    onAssign(id);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-brand-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-brand-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand-blue">
            <User2 className="h-4 w-4" />
          </div>
          <h2 className="flex-1 text-base font-semibold text-brand-deep">{title}</h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:bg-slate-100 hover:text-brand-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-brand-border px-4 py-3">
          <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 py-2 focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/20">
            <Search className="h-4 w-4 shrink-0 text-brand-muted" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search members…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 text-sm text-brand-ink placeholder:text-brand-muted focus:outline-none"
            />
          </div>
        </div>

        {/* Member list */}
        <div className="max-h-64 overflow-y-auto py-2">
          {allowUnassign && (
            <button
              type="button"
              onClick={() => select(null)}
              className={cn(
                "flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-brand-subtle",
                !currentAssigneeId && "bg-blue-50/60"
              )}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-brand-muted">
                <User2 className="h-4 w-4" />
              </span>
              <span className="flex-1 text-sm text-brand-muted">Unassigned</span>
              {!currentAssigneeId && <Check className="h-4 w-4 text-brand-blue" />}
            </button>
          )}

          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-brand-muted">
              No members match &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((m) => {
              const active = m.id === currentAssigneeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => select(m.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-brand-subtle",
                    active && "bg-blue-50/60"
                  )}
                >
                  <Avatar name={m.name} src={m.avatarUrl ?? null} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-brand-deep">
                      {m.name}
                    </div>
                    <div className="truncate text-xs text-brand-muted">{m.email}</div>
                  </div>
                  {m.role ? (
                    <span className="pill bg-slate-100 text-brand-muted">
                      {m.role}
                    </span>
                  ) : null}
                  {active && <Check className="h-4 w-4 shrink-0 text-brand-blue" />}
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-brand-border px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-8 w-full px-4 text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
