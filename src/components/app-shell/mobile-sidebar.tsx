"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";
import type { Workspace } from "@/lib/supabase/types";

interface Props {
  workspace: Workspace | null;
  workspaces?: Workspace[];
  user: { fullName: string | null; email: string; avatarUrl: string | null };
  workspaceScore?: number;
}

export function MobileSidebar({ workspace, workspaces, user, workspaceScore }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-brand-border bg-white text-brand-ink shadow-sm lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-4 w-4" />
      </button>
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          open ? "" : "pointer-events-none"
        )}
        aria-hidden={!open}
      >
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className={cn(
            "absolute inset-0 bg-slate-900/50 transition-opacity",
            open ? "opacity-100" : "opacity-0"
          )}
        />
        <div
          className={cn(
            "absolute left-0 top-0 flex h-full w-[288px] transition-transform duration-200 ease-out",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* re-use the desktop sidebar inside the drawer container */}
          <div className="relative flex h-full flex-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-2 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-white/30"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex h-full w-full lg:hidden">
              <Sidebar
                workspace={workspace}
                workspaces={workspaces}
                user={user}
                forceMobile
                workspaceScore={workspaceScore}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
