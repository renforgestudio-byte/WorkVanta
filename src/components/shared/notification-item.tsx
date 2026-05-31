"use client";

import Link from "next/link";
import { useTransition } from "react";
import {
  AtSign,
  Bell,
  CheckCircle2,
  CreditCard,
  Loader2,
  PlugZap,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  archiveNotification,
  markNotificationRead,
} from "@/app/actions/notifications";

export interface NotificationRow {
  id: string;
  title: string;
  body: string | null;
  category: string;
  priority: string;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
}

function iconFor(category: string) {
  switch (category) {
    case "mention":
      return AtSign;
    case "billing":
      return CreditCard;
    case "integration":
      return PlugZap;
    case "ai":
      return Sparkles;
    case "approval":
      return CheckCircle2;
    default:
      return Bell;
  }
}

/**
 * Single notification row used in both the topbar NotificationCenter dropdown
 * and the full `/notifications` inbox. Read + archive are server actions
 * scoped by RLS to the recipient.
 */
export function NotificationItem({
  notification,
  compact,
}: {
  notification: NotificationRow;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const Icon = iconFor(notification.category);
  const unread = !notification.read_at;

  function markRead() {
    startTransition(async () => {
      await markNotificationRead(notification.id);
    });
  }
  function archive() {
    startTransition(async () => {
      await archiveNotification(notification.id);
    });
  }

  const inner = (
    <div className="flex items-start gap-3">
      <span
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          unread ? "bg-blue-50 text-brand-blue" : "bg-slate-100 text-brand-muted"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm",
            unread ? "font-semibold text-brand-deep" : "text-brand-ink"
          )}
        >
          {notification.title}
        </p>
        {notification.body ? (
          <p className="mt-0.5 line-clamp-2 text-xs text-brand-muted">
            {notification.body}
          </p>
        ) : null}
        <time className="mt-0.5 block text-[11px] text-brand-muted">
          {new Date(notification.created_at).toLocaleString()}
        </time>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "group relative rounded-lg px-3 py-2.5 transition-colors hover:bg-brand-subtle",
        unread && "bg-blue-50/40",
        compact && "px-2 py-2"
      )}
    >
      {notification.link_url ? (
        <Link href={notification.link_url} onClick={markRead}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={markRead} className="block w-full text-left">
          {inner}
        </button>
      )}
      {!compact ? (
        <div className="absolute right-2 top-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-muted" />
          ) : (
            <button
              type="button"
              onClick={archive}
              aria-label="Archive"
              className="rounded-md p-1 text-brand-muted hover:bg-slate-200 hover:text-brand-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
