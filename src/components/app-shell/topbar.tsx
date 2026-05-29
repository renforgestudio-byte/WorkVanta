import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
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
    <header className="sticky top-0 z-30 border-b border-brand-border bg-white/90 shadow-[0_1px_0_rgba(15,23,42,0.03)] backdrop-blur">
      <PlatformBanner visitorAudience="authenticated" />
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        {leading}
        <div className="hidden min-w-0 md:block">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-brand-muted">
            Workspace
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Active
            </span>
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
          <UserMenu user={user} showSuperAdminLink={isSuperAdmin} />
        </div>
      </div>
    </header>
  );
}
