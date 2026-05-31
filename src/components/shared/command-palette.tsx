"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CornerDownLeft,
  Target,
  Users,
  Building2,
  Briefcase,
  ListTodo,
  CalendarClock,
  FileText,
  BookOpenCheck,
  Calendar,
  Mail,
  Settings,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { globalSearch, type SearchResultItem } from "@/app/actions/search";
import { cn } from "@/lib/utils";

// Module-level event bus so any component can open/close the palette.
type Listener = (open: boolean) => void;
const listeners = new Set<Listener>();

export function openCommandPalette() {
  listeners.forEach((l) => l(true));
}
export function closeCommandPalette() {
  listeners.forEach((l) => l(false));
}

interface Command {
  id: string;
  label: string;
  icon: typeof Search;
  href: string;
  group: "navigate" | "create" | "settings";
  shortcut?: string;
}

const COMMANDS: Command[] = [
  // Navigation
  { id: "go-dashboard", label: "Go to Dashboard", icon: ArrowRight, href: "/app/dashboard", group: "navigate" },
  { id: "go-crm", label: "Go to CRM", icon: ArrowRight, href: "/app/crm", group: "navigate" },
  { id: "go-leads", label: "Go to Leads", icon: ArrowRight, href: "/app/crm/leads", group: "navigate" },
  { id: "go-pipeline", label: "Go to Pipeline", icon: ArrowRight, href: "/app/crm/pipeline", group: "navigate" },
  { id: "go-contacts", label: "Go to Contacts", icon: ArrowRight, href: "/app/crm/contacts", group: "navigate" },
  { id: "go-companies", label: "Go to Companies", icon: ArrowRight, href: "/app/crm/companies", group: "navigate" },
  { id: "go-clients", label: "Go to Clients", icon: ArrowRight, href: "/app/crm/clients", group: "navigate" },
  { id: "go-tasks", label: "Go to Tasks", icon: ArrowRight, href: "/app/tasks", group: "navigate" },
  { id: "go-calendar", label: "Go to Calendar", icon: Calendar, href: "/app/calendar", group: "navigate" },
  { id: "go-meetings", label: "Go to Meetings", icon: CalendarClock, href: "/app/meetings", group: "navigate" },
  { id: "go-documents", label: "Go to Documents", icon: FileText, href: "/app/documents", group: "navigate" },
  { id: "go-sops", label: "Go to SOPs", icon: BookOpenCheck, href: "/app/sops", group: "navigate" },
  { id: "go-inbox", label: "Go to Messages", icon: Mail, href: "/app/messages", group: "navigate" },
  { id: "go-reports", label: "Go to Reports", icon: ArrowRight, href: "/app/reports", group: "navigate" },
  { id: "go-integrations", label: "Workspace Integrations", icon: Settings, href: "/app/integrations", group: "settings" },
  { id: "go-billing", label: "Workspace Billing", icon: CreditCard, href: "/app/billing", group: "settings" },
  { id: "go-settings", label: "Workspace Settings", icon: Settings, href: "/app/settings", group: "settings" },
  // Quick create
  { id: "new-lead", label: "New Lead", icon: Target, href: "/app/crm/leads?create=lead", group: "create" },
  { id: "new-contact", label: "New Contact", icon: Users, href: "/app/crm/contacts?create=contact", group: "create" },
  { id: "new-company", label: "New Company", icon: Building2, href: "/app/crm/companies?create=company", group: "create" },
  { id: "new-deal", label: "New Deal", icon: Briefcase, href: "/app/crm/pipeline?create=deal", group: "create" },
  { id: "new-task", label: "New Task", icon: ListTodo, href: "/app/tasks?create=task", group: "create" },
  { id: "new-meeting", label: "New Meeting", icon: CalendarClock, href: "/app/meetings?create=meeting", group: "create" },
  { id: "new-document", label: "New Document", icon: FileText, href: "/app/documents?create=document", group: "create" },
];

const ENTITY_LABEL: Record<SearchResultItem["type"], string> = {
  lead: "Lead",
  deal: "Deal",
  contact: "Contact",
  company: "Company",
  client: "Client",
  task: "Task",
  sop: "SOP",
  document: "Document",
  calendar_event: "Event",
};

const ENTITY_ICON: Record<SearchResultItem["type"], typeof Search> = {
  lead: Target,
  deal: Briefcase,
  contact: Users,
  company: Building2,
  client: Users,
  task: ListTodo,
  sop: BookOpenCheck,
  document: FileText,
  calendar_event: CalendarClock,
};

/**
 * Unified Cmd+K palette. Combines GlobalSearch (workspace-wide record search)
 * and CommandMenu (navigation + quick-create actions) in one dialog.
 * Mount once at the AppShell level; open from anywhere via openCommandPalette().
 */
export function CommandPalette({
  shortcutsEnabled = true,
}: {
  /** When false, the ⌘K/Ctrl+K shortcut is disabled (still openable via the trigger button). */
  shortcutsEnabled?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [highlighted, setHighlighted] = useState(0);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Subscribe to module-level open/close events.
  useEffect(() => {
    const listener: Listener = (next) => setOpen(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  // Global Cmd+K / Ctrl+K trigger (respects the user's keyboard-shortcuts preference).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMac = navigator.platform.toLowerCase().includes("mac");
      const cmdK =
        e.key.toLowerCase() === "k" && (isMac ? e.metaKey : e.ctrlKey);
      if (cmdK && shortcutsEnabled) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, shortcutsEnabled]);

  // Reset state when opened/closed.
  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setHighlighted(0);
      // Defer focus to next tick so the input mounts first.
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Debounced search.
  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const res = await globalSearch({ q: trimmed, perTypeLimit: 5 });
        if ("ok" in res && res.ok) setResults(res.results);
        else setResults([]);
      });
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, open]);

  // Filter commands by query.
  const filteredCommands = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return COMMANDS;
    return COMMANDS.filter((c) => c.label.toLowerCase().includes(trimmed));
  }, [query]);

  // Combined flat list for keyboard navigation: results first, then commands.
  const flat = useMemo(
    () => [
      ...results.map((r) => ({ kind: "result" as const, item: r })),
      ...filteredCommands.map((c) => ({ kind: "command" as const, item: c })),
    ],
    [results, filteredCommands]
  );

  // Reset highlight when list changes.
  useEffect(() => {
    setHighlighted(0);
  }, [flat.length]);

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  function onInputKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = flat[highlighted];
      if (!chosen) return;
      const href =
        chosen.kind === "result" ? chosen.item.href : chosen.item.href;
      navigate(href);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => setOpen(false)}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-brand-border px-4 py-3">
          <Search className="h-4 w-4 text-brand-muted" />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-sm text-brand-ink outline-none placeholder:text-brand-muted"
            placeholder="Search records, jump to a page, or run a command…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
            aria-label="Search and commands"
          />
          <kbd className="hidden rounded border border-brand-border px-1.5 py-0.5 text-[10px] text-brand-muted sm:inline">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto py-2">
          {flat.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-brand-muted">
              {query.trim().length < 2
                ? "Type to search records or jump to a page."
                : "No matches."}
            </div>
          ) : (
            <CommandList
              flat={flat}
              highlighted={highlighted}
              setHighlighted={setHighlighted}
              onSelect={navigate}
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-brand-border bg-brand-subtle px-4 py-2 text-[11px] text-brand-muted">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-brand-border bg-brand-surface px-1.5">↑</kbd>
            <kbd className="rounded border border-brand-border bg-brand-surface px-1.5">↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-brand-border bg-brand-surface px-1.5">
              <CornerDownLeft className="inline h-3 w-3" />
            </kbd>
            open
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-brand-border bg-brand-surface px-1.5">⌘</kbd>
            <kbd className="rounded border border-brand-border bg-brand-surface px-1.5">K</kbd>
            toggle
          </span>
        </div>
      </div>
    </div>
  );
}

interface CommandListProps {
  flat: Array<
    | { kind: "result"; item: SearchResultItem }
    | { kind: "command"; item: Command }
  >;
  highlighted: number;
  setHighlighted: (n: number) => void;
  onSelect: (href: string) => void;
}

function CommandList({
  flat,
  highlighted,
  setHighlighted,
  onSelect,
}: CommandListProps) {
  // Group sections in render: matching records, then nav, then create, then settings.
  const sections: Array<{ label: string; indexes: number[] }> = [];
  flat.forEach((entry, idx) => {
    let label: string;
    if (entry.kind === "result") label = "Records";
    else if (entry.item.group === "navigate") label = "Jump to";
    else if (entry.item.group === "create") label = "Create";
    else label = "Settings";
    const existing = sections.find((s) => s.label === label);
    if (existing) existing.indexes.push(idx);
    else sections.push({ label, indexes: [idx] });
  });

  return (
    <>
      {sections.map((section) => (
        <div key={section.label} className="py-1">
          <div className="px-4 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
            {section.label}
          </div>
          <ul>
            {section.indexes.map((idx) => {
              const entry = flat[idx];
              const isHighlighted = idx === highlighted;
              const Icon =
                entry.kind === "result"
                  ? ENTITY_ICON[entry.item.type]
                  : entry.item.icon;
              const title =
                entry.kind === "result" ? entry.item.title : entry.item.label;
              const subtitle =
                entry.kind === "result"
                  ? `${ENTITY_LABEL[entry.item.type]}${entry.item.subtitle ? ` · ${entry.item.subtitle}` : ""}`
                  : null;
              return (
                <li key={`${entry.kind}-${idx}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlighted(idx)}
                    onClick={() => onSelect(entry.item.href)}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-2 text-left text-sm",
                      isHighlighted
                        ? "bg-brand-blue/10 text-brand-deep"
                        : "text-brand-ink hover:bg-brand-subtle"
                    )}
                  >
                    <Icon className="h-4 w-4 text-brand-muted" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{title}</div>
                      {subtitle ? (
                        <div className="truncate text-[11px] text-brand-muted">
                          {subtitle}
                        </div>
                      ) : null}
                    </div>
                    {isHighlighted ? (
                      <CornerDownLeft className="h-3.5 w-3.5 text-brand-muted" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

/**
 * Trigger button suitable for the Topbar. Shows a "Search… ⌘K" affordance.
 */
export function CommandPaletteTrigger() {
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      className="group flex h-10 w-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand-border bg-brand-subtle px-0 text-sm text-brand-muted shadow-sm transition hover:border-brand-blue/40 hover:bg-brand-surface sm:w-full sm:max-w-md sm:justify-start sm:px-3"
      aria-label="Open command palette"
    >
      <Search className="h-4 w-4" />
      <span className="hidden flex-1 truncate text-left sm:block">
        Search WorkVanta…
      </span>
      <kbd className="hidden rounded border border-brand-border bg-brand-surface px-1.5 py-0.5 text-[10px] sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}
