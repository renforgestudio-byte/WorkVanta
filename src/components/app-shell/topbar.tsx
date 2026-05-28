import type { ReactNode } from "react";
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
  user: {
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  notifications: NotificationItem[];
  unreadCount: number;
  isSuperAdmin?: boolean;
  /** Server action wired to mark all current user's notifications as read. */
  markAllReadAction?: (formData: FormData) => void | Promise<void>;
  leading?: ReactNode;
}

export function Topbar({
  workspaceName,
  user,
  notifications,
  unreadCount,
  isSuperAdmin,
  markAllReadAction,
  leading,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <PlatformBanner visitorAudience="authenticated" />
      <div className="flex h-16 items-center gap-3 border-b border-brand-border px-4 md:px-6">
        {leading}
      <div className="hidden items-center gap-2 rounded-lg border border-brand-border bg-slate-50 px-3 py-1.5 text-sm md:flex">
        <span className="text-xs text-brand-muted">Workspace:</span>
        <span className="font-medium text-brand-deep">
          {workspaceName ?? "—"}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <CommandPaletteTrigger />
      </div>
      <div className="flex items-center gap-2">
        <NotificationCenter
          notifications={notifications}
          unreadCount={unreadCount}
          markAllReadAction={markAllReadAction}
        />
        <QuickCreateButton />
        <UserMenu user={user} showSuperAdminLink={isSuperAdmin} />
      </div>
      </div>
    </header>
  );
}
