"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bookmark, Plus, Save, Trash2, Users2, X } from "lucide-react";
import {
  deleteSavedView,
  listSavedViews,
  saveSavedView,
  updateSavedView,
  type SavedView,
} from "@/app/actions/saved-views";
import { DropdownContent, DropdownItem, DropdownMenu, DropdownTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface SavedViewsProps {
  scope: string;
  /** URL params that compose a "view". Defaults to common filter keys. */
  viewKeys?: string[];
  /** Whether the current user can create shared views. */
  canShare?: boolean;
}

const DEFAULT_VIEW_KEYS = [
  "q",
  "status",
  "source",
  "assignee",
  "owner",
  "from",
  "to",
  "tab",
  "sort",
  "sortDir",
  "columns",
  "density",
];

/**
 * Pill bar above tables. Lists shared + own private views, applies them by
 * pushing their config to the URL, and lets users save the current URL state
 * as a new view.
 */
export function SavedViews({
  scope,
  viewKeys = DEFAULT_VIEW_KEYS,
  canShare = true,
}: SavedViewsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [views, setViews] = useState<SavedView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [, startTransition] = useTransition();
  const [showSave, setShowSave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    startTransition(async () => {
      const res = await listSavedViews(scope);
      if (cancelled) return;
      if ("ok" in res && res.ok) setViews(res.views);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [scope]);

      

  // Capture the current URL state as a view config.
  function captureConfig(): Record<string, string> {
    const config: Record<string, string> = {};
    for (const key of viewKeys) {
      const v = search.get(key);
      if (v != null && v !== "") config[key] = v;
    }
    return config;
  }

  // Apply a saved view by replacing the relevant URL params.
  function applyView(view: SavedView) {
    const next = new URLSearchParams();
    // Preserve params that AREN'T part of the view config (like deeplink focus).
    search.forEach((value, key) => {
      if (!viewKeys.includes(key)) next.set(key, value);
    });
    // Layer the saved config on top.
    for (const [k, v] of Object.entries(view.config)) {
      if (v != null && v !== "") next.set(k, String(v));
    }
    next.set("view", view.id);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const activeId = search.get("view");
  const currentConfig = captureConfig();
  const isUnsaved =
    Object.keys(currentConfig).length > 0 &&
    !views.some((v) => sameConfig(v.config as Record<string, string>, currentConfig));

  async function onSave(name: string, isShared: boolean) {
    setError(null);
    const res = await saveSavedView({
      scope,
      name,
      is_shared: isShared,
      is_default: false,
      config: currentConfig,
    });
    if ("error" in res && res.error) {
      setError(res.error);
      return;
    }
    setShowSave(false);
    // Refresh views
    const refreshed = await listSavedViews(scope);
    if ("ok" in refreshed && refreshed.ok) setViews(refreshed.views);
    setAnnouncement(`Saved view "${name}"`);
    setTimeout(() => setAnnouncement(null), 3000);
  }

  async function onDelete(id: string) {
    const ok = window.confirm("Delete this saved view? This cannot be undone.");
    if (!ok) return;
    setBusyId(id);
    const res = await deleteSavedView({ id });
    setBusyId(null);
    if ("ok" in res && res.ok) setViews((vs) => vs.filter((v) => v.id !== id));
    setAnnouncement("Deleted view");
    setTimeout(() => setAnnouncement(null), 3000);
  }

  async function onRename(id: string, name: string) {
    setBusyId(id);
    const res = await updateSavedView({ id, name: name.trim() });
    setBusyId(null);
    if (res.error) {
      setError(res.error);
      return;
    }
    setEditingId(null);
    const refreshed = await listSavedViews(scope);
    if ("ok" in refreshed && refreshed.ok) setViews(refreshed.views);
    setAnnouncement(`Renamed view to "${name}"`);
    setTimeout(() => setAnnouncement(null), 3000);
  }

  async function onSetDefault(id: string) {
    setBusyId(id);
    const res = await updateSavedView({ id, is_default: true });
    setBusyId(null);
    if (res.error) {
      setError(res.error);
      return;
    }
    const refreshed = await listSavedViews(scope);
    if ("ok" in refreshed && refreshed.ok) setViews(refreshed.views);
    setAnnouncement("Default view updated");
    setTimeout(() => setAnnouncement(null), 3000);
  }

  async function onToggleShared(id: string, next: boolean) {
    setBusyId(id);
    const res = await updateSavedView({ id, is_shared: next });
    setBusyId(null);
    if (res.error) {
      setError(res.error);
      return;
    }
    const refreshed = await listSavedViews(scope);
    if ("ok" in refreshed && refreshed.ok) setViews(refreshed.views);
    setAnnouncement(next ? "Shared view" : "Unshared view");
    setTimeout(() => setAnnouncement(null), 3000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-brand-muted">
        <Bookmark className="h-3 w-3" />
        Views
      </span>
      {loaded && views.length === 0 ? (
        <span className="text-xs text-brand-muted">No saved views yet.</span>
      ) : null}
      {views.map((view) => (
        <div key={view.id} className="group relative inline-flex items-center">
          <button
            type="button"
            onClick={() => applyView(view)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition",
              activeId === view.id
                ? "border-brand-blue bg-brand-blue/10 text-brand-deep"
                : "border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-subtle"
            )}
          >
            {view.is_shared ? (
              <Users2 className="h-3 w-3 text-brand-muted" />
            ) : null}
            <span className="inline-flex items-center gap-1">
              {view.name}
              {view.is_default ? (
                <span className="ml-1 rounded-full bg-yellow-50 px-1 text-xxs text-yellow-700">Default</span>
              ) : null}
            </span>
          </button>

          <DropdownMenu>
            <button
              type="button"
              onClick={() => applyView(view)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition",
                activeId === view.id
                  ? "border-brand-blue bg-brand-blue/10 text-brand-deep"
                  : "border-brand-border bg-brand-surface text-brand-ink hover:bg-brand-subtle"
              )}
            >
              {view.is_shared ? (
                <Users2 className="h-3 w-3 text-brand-muted" />
              ) : null}
              <span className="inline-flex items-center gap-1">
                {view.name}
                {view.is_default ? (
                  <span className="ml-1 rounded-full bg-yellow-50 px-1 text-xxs text-yellow-700">Default</span>
                ) : null}
              </span>
            </button>

            <DropdownTrigger>
              <span className="h-6 w-6 rounded-full text-brand-muted hover:bg-slate-100">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
              </span>
            </DropdownTrigger>

            <DropdownContent className="absolute left-0 top-full z-40 mt-2 w-48 rounded border bg-brand-surface p-2 shadow-elevated transition transform duration-150 ease-out origin-top-left">
              {editingId === view.id ? (
                <div className="flex items-center gap-2">
                  <input
                    className="input h-8 flex-1 text-sm"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    maxLength={80}
                  />
                  <button
                    className="btn-primary h-8 px-2 text-xs"
                    onClick={() => onRename(view.id, editingName)}
                    disabled={!editingName.trim() || busyId === view.id}
                  >
                    Save
                  </button>
                  <button className="text-brand-muted" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              ) : (
                <div className="space-y-1">
                  <DropdownItem onSelect={() => {
                    setEditingId(view.id);
                    setEditingName(view.name);
                  }}>
                    Rename
                  </DropdownItem>
                  {!view.is_default ? (
                    <DropdownItem onSelect={() => onSetDefault(view.id)}>
                      Set as default
                    </DropdownItem>
                  ) : (
                    <div className="text-sm text-brand-muted">Default view</div>
                  )}
                  {canShare ? (
                    <DropdownItem onSelect={() => onToggleShared(view.id, !view.is_shared)}>
                      {view.is_shared ? "Unshare" : "Share with team"}
                    </DropdownItem>
                  ) : null}
                </div>
              )}
            </DropdownContent>
          </DropdownMenu>
        </div>
      ))}
      
      {isUnsaved ? (
        <button
          type="button"
          onClick={() => setShowSave(true)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-brand-blue/60 px-3 py-1 text-xs font-medium text-brand-blue hover:bg-brand-blue/5"
        >
          <Save className="h-3 w-3" />
          Save current view
        </button>
      ) : null}

      {!isUnsaved && views.length === 0 ? null : null}

      {showSave ? (
        <SaveViewPopover
          onCancel={() => setShowSave(false)}
          onSave={onSave}
          canShare={canShare}
          error={error}
        />
      ) : null}
      {/* ARIA live region for announcements */}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}

function SaveViewPopover({
  onCancel,
  onSave,
  canShare,
  error,
}: {
  onCancel: () => void;
  onSave: (name: string, isShared: boolean) => Promise<void>;
  canShare: boolean;
  error: string | null;
}) {
  const [name, setName] = useState("");
  const [isShared, setIsShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onCancel();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [onCancel]);

  return (
    <div
      ref={ref}
      className="z-30 inline-flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface p-2 shadow-elevated"
    >
      <input
        autoFocus
        placeholder="View name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="input h-8 w-44 text-sm"
        maxLength={80}
      />
      {canShare ? (
        <label className="inline-flex items-center gap-1.5 text-xs text-brand-muted">
          <input
            type="checkbox"
            checked={isShared}
            onChange={(e) => setIsShared(e.target.checked)}
          />
          Share with team
        </label>
      ) : null}
      <button
        type="button"
        disabled={!name.trim() || busy}
        onClick={async () => {
          setBusy(true);
          await onSave(name.trim(), isShared);
          setBusy(false);
        }}
        className="btn-primary h-8 px-3 text-xs"
      >
        <Plus className="h-3 w-3" />
        Save
      </button>
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel"
        className="text-brand-muted hover:text-brand-ink"
      >
        <X className="h-4 w-4" />
      </button>
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </div>
  );
}

function sameConfig(a: Record<string, string>, b: Record<string, string>) {
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (String(a[k]) !== String(b[k])) return false;
  return true;
}
