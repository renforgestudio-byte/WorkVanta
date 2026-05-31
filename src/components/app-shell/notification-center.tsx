"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export interface NotificationItem {
  id: string;
  title: string;
  body: string | null;
  link_url: string | null;
  category: string;
  priority: string;
  read_at: string | null;
  created_at: string;
}

interface NotificationCenterProps {
  notifications: NotificationItem[];
  unreadCount: number;
  /** Server action invoked when user clicks "Mark all read". */
  markAllReadAction?: (formData: FormData) => void | Promise<void>;
  viewAllHref?: string;
}

export function NotificationCenter({
  notifications,
  unreadCount,
  markAllReadAction,
  viewAllHref = "/app/notifications",
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications — ${unreadCount} unread`
            : "Notifications"
        }
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-border text-brand-ink hover:bg-brand-subtle"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-danger px-1 text-[10px] font-semibold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-full z-40 mt-2 w-[360px] overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        >
          <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-3">
            <div className="text-sm font-semibold text-brand-deep">
              Notifications
            </div>
            {unreadCount > 0 && markAllReadAction ? (
              <form action={markAllReadAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                >
                  <Check className="h-3 w-3" />
                  Mark all read
                </button>
              </form>
            ) : null}
          </div>
          <ul className="max-h-96 divide-y divide-brand-border overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-brand-muted">
                <Inbox className="mx-auto mb-2 h-6 w-6 text-brand-muted/60" />
                You&apos;re all caught up
              </li>
            ) : (
              notifications.map((n) => {
                const unread = n.read_at === null;
                const content = (
                  <div
                    className={cn(
                      "flex gap-3 px-4 py-3 transition-colors",
                      unread ? "bg-blue-50/40" : "bg-brand-surface",
                      n.link_url && "hover:bg-brand-subtle"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 h-2 w-2 shrink-0 rounded-full",
                        unread ? "bg-brand-blue" : "bg-transparent"
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-brand-ink">
                        {n.title}
                      </div>
                      {n.body ? (
                        <div className="line-clamp-2 text-xs text-brand-muted">
                          {n.body}
                        </div>
                      ) : null}
                      <div
                        className="mt-0.5 text-[11px] text-brand-muted"
                        suppressHydrationWarning
                      >
                        {mounted ? formatRelative(n.created_at) : "\u00A0"}
                      </div>
                    </div>
                  </div>
                );
                return (
                  <li key={n.id}>
                    {n.link_url ? (
                      <Link
                        href={n.link_url}
                        onClick={() => setOpen(false)}
                        className="block"
                      >
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })
            )}
          </ul>
          <div className="border-t border-brand-border bg-brand-subtle px-4 py-2">
            <Link
              href={viewAllHref}
              onClick={() => setOpen(false)}
              className="block text-center text-sm font-medium text-brand-blue hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatRelative(iso: string): string {
  try {
    return formatDistanceToNow(new Date(iso), { addSuffix: true });
  } catch {
    return "";
  }
}
