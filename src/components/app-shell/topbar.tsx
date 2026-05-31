import type { ReactNode } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, ChevronDown } from "lucide-react";
import {
  NotificationCenter,
  type NotificationItem,
} from "./notification-center";
import { UserMenu } from "./user-menu";
import { QuickCreateButton } from "./quick-create-button";
import { CommandPaletteTrigger } from "@/components/shared/command-palette";
import { PlatformBanner } from "@/components/cms/platform-banner";

interface TopbarProps {
  workspaceName?: string | null;
  workspaceLogoUrl?: string | null;
  workspaceIndustry?: string | null;
  user: {
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  userRole?: string;
  notifications: NotificationItem[];
  unreadCount: number;
  isSuperAdmin?: boolean;
  /** Server action wired to mark all current user's notifications as read. */
  markAllReadAction?: (formData: FormData) => void | Promise<void>;
  leading?: ReactNode;
}

export function Topbar({
  workspaceName,
  workspaceLogoUrl,
  workspaceIndustry,
  user,
  userRole,
  notifications,
  unreadCount,
  isSuperAdmin,
  markAllReadAction,
  leading,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-brand-border bg-brand-surface/90 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur">
      <PlatformBanner visitorAudience="authenticated" />
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        {leading}
        <Link
          href="/app/settings"
          className="hidden h-10 min-w-0 max-w-[280px] items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-3 text-sm font-semibold text-brand-deep shadow-sm transition hover:border-brand-blue/30 hover:bg-brand-subtle lg:flex"
        >
          <WorkspaceLogo logoUrl={workspaceLogoUrl} workspaceName={workspaceName} />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{workspaceName ?? "Workspace"}</span>
            <span className="block truncate text-[11px] font-medium capitalize text-brand-muted">
              {workspaceIndustry?.replace(/_/g, " ") ?? "Workspace"}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-brand-muted" />
        </Link>
        <div className="hidden min-w-0 md:block lg:hidden">
          <div className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-brand-muted">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
            Active workspace
          </div>
          <div className="max-w-[260px] truncate text-sm font-semibold text-brand-deep">
            {workspaceName ?? "Workspace"}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center px-1 md:px-6">
          <div className="w-full max-w-xl">
            <CommandPaletteTrigger />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <NotificationCenter
            notifications={notifications}
            unreadCount={unreadCount}
            markAllReadAction={markAllReadAction}
          />
          <QuickCreateButton />
          <UserMenu
            user={user}
            role={userRole}
            showSuperAdminLink={isSuperAdmin}
          />
        </div>
      </div>
    </header>
  );
}

function WorkspaceLogo({
  logoUrl,
  workspaceName,
}: {
  logoUrl?: string | null;
  workspaceName?: string | null;
}) {
  if (logoUrl) {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-brand-border bg-brand-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-brand-blue ring-1 ring-blue-100">
      <Building2 className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">{workspaceName ?? "Workspace"}</span>
    </span>
  );
}
