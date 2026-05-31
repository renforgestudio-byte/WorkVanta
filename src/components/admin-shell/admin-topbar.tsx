import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

interface AdminTopbarProps {
  user: {
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
}

export function AdminTopbar({ user }: AdminTopbarProps) {
  const displayName = user.fullName ?? user.email.split("@")[0];
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-brand-border bg-brand-surface/95 px-4 backdrop-blur md:px-6">
      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Super Admin mode</span>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <Link
          href="/app"
          className="hidden items-center gap-1 text-xs font-medium text-brand-muted hover:text-brand-ink md:inline-flex"
        >
          Workspace view
          <ExternalLink className="h-3 w-3" />
        </Link>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="text-xs font-medium text-brand-muted hover:text-brand-ink"
          >
            Sign out
          </button>
        </form>
        <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-2 py-1.5 text-sm">
          <Avatar name={displayName} src={user.avatarUrl} size="sm" />
          <div className="hidden md:block">
            <div className="text-sm font-medium text-brand-ink">{displayName}</div>
            <div className="text-[11px] text-brand-muted">{user.email}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
