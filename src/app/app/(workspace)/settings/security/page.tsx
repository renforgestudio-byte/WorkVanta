import Link from "next/link";
import { KeyRound, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export const metadata = { title: "Security settings" };

export default async function SecuritySettingsPage() {
  const ctx = await requireWorkspaceContext();

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Account security and active sessions." />
      <SettingsSubnav />

      <div className="grid max-w-2xl grid-cols-1 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
            <KeyRound className="h-4 w-4 text-brand-violet" />
            Password
          </div>
          <p className="mt-2 text-sm text-brand-muted">
            Change your password via the secure reset flow. We&apos;ll email{" "}
            <strong>{ctx.user.email}</strong> a link to set a new one.
          </p>
          <Link href="/forgot-password" className="btn-secondary mt-3 h-9 px-3 text-sm">
            Send password reset link
          </Link>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
            <ShieldCheck className="h-4 w-4 text-brand-violet" />
            Session
          </div>
          <p className="mt-2 text-sm text-brand-muted">
            You&apos;re signed in as <strong>{ctx.user.email}</strong> in the{" "}
            <strong>{ctx.workspace.name}</strong> workspace with the{" "}
            <strong>{ctx.role}</strong> role.
          </p>
          <p className="mt-2 text-xs text-brand-muted">
            Multi-factor authentication and session management activate when the
            account security provider is configured (Phase 7).
          </p>
          <Link href="/auth/signout" className="btn-secondary mt-3 h-9 px-3 text-sm">
            Sign out
          </Link>
        </div>
      </div>
    </div>
  );
}
