"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings, ShieldCheck, User } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

interface UserMenuProps {
  user: {
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  role?: string;
  /** When true, shows a "Super Admin" link to /admin in the menu. */
  showSuperAdminLink?: boolean;
}

export function UserMenu({ user, role, showSuperAdminLink }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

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

  const displayName = user.fullName ?? user.email.split("@")[0];

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-2 text-sm shadow-sm transition hover:border-brand-blue/30 hover:bg-brand-subtle"
      >
        <Avatar name={displayName} src={user.avatarUrl} size="sm" />
        <span className="hidden min-w-0 text-left lg:block">
          <span className="block max-w-[140px] truncate font-semibold leading-4 text-brand-deep">
            {displayName}
          </span>
          <span className="block max-w-[140px] truncate text-[11px] capitalize leading-3 text-brand-muted">
            {role ?? "Member"}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-brand-muted" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        >
          <div className="flex gap-3 border-b border-brand-border px-4 py-3">
            <Avatar name={displayName} src={user.avatarUrl} size="md" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-brand-deep">
                {displayName}
              </div>
              <div className="truncate text-xs text-brand-muted">
                {user.email}
              </div>
              <div className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-brand-muted">
                {role ?? "Member"}
              </div>
            </div>
          </div>
          <ul className="py-1">
            <MenuLink
              href="/app/profile"
              icon={<User className="h-4 w-4" />}
              onClick={() => setOpen(false)}
            >
              Profile
            </MenuLink>
            <MenuLink
              href="/app/settings"
              icon={<Settings className="h-4 w-4" />}
              onClick={() => setOpen(false)}
            >
              Workspace settings
            </MenuLink>
            {showSuperAdminLink ? (
              <MenuLink
                href="/admin"
                icon={<ShieldCheck className="h-4 w-4" />}
                onClick={() => setOpen(false)}
              >
                Super Admin
              </MenuLink>
            ) : null}
          </ul>
          <div className="border-t border-brand-border bg-brand-subtle px-2 py-2">
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-brand-ink hover:bg-brand-surface"
              >
                <LogOut className="h-4 w-4 text-brand-muted" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        role="menuitem"
        onClick={onClick}
        className="flex items-center gap-2 px-4 py-2 text-sm text-brand-ink hover:bg-brand-subtle"
      >
        <span className="text-brand-muted">{icon}</span>
        <span>{children}</span>
      </Link>
    </li>
  );
}
