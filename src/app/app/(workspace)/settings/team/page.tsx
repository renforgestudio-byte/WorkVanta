import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { env, isResendConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getMembers, listPendingInvitations } from "@/lib/services";
import { InviteDrawer } from "@/components/create/invite-drawer";
import { MemberRow } from "@/components/admin/member-row";
import { InvitationRow } from "@/components/admin/invitation-row";
import { SettingsSubnav } from "@/components/settings/settings-subnav";

type MemberRecord = {
  id: string;
  role: string;
  joined_at: string;
  profiles:
    | { id: string; email: string; full_name: string | null; avatar_url: string | null }
    | { id: string; email: string; full_name: string | null; avatar_url: string | null }[]
    | null;
};

type InvitationRecord = {
  id: string;
  email: string;
  role: string;
  token: string;
  expires_at: string;
};

export default async function TeamSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const [membersData, pendingData] = await Promise.all([
    getMembers(ctx.workspace.id),
    listPendingInvitations(ctx.workspace.id),
  ]);
  const members = membersData as MemberRecord[];
  const pending = pendingData as InvitationRecord[];
  const canInvite = ctx.role === "owner" || ctx.role === "admin";
  const emailReady = isResendConfigured();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        subtitle="Invite teammates, manage roles, and revoke access."
        actions={
          canInvite ? (
            <Link
              href="/app/settings/team?create=invite"
              className="btn-primary h-9 px-4 text-sm"
            >
              Invite member
            </Link>
          ) : null
        }
      />

      <SettingsSubnav />

      <Card>
        <CardHeader title={`Members (${members.length})`} />
        <CardBody>
          <ul className="divide-y divide-brand-border">
            {members.map((m) => {
              const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
              if (!p) return null;
              return (
                <MemberRow
                  key={m.id}
                  member={{ id: m.id, role: m.role, profile: p }}
                  canManage={canInvite}
                />
              );
            })}
          </ul>
        </CardBody>
      </Card>

      {canInvite ? (
        <Card>
          <CardHeader
            title={`Pending invitations (${pending.length})`}
            subtitle="Outstanding invites that haven't been accepted yet."
          />
          <CardBody>
            {pending.length === 0 ? (
              <p className="py-2 text-sm text-brand-muted">
                No pending invitations.
              </p>
            ) : (
              <ul className="divide-y divide-brand-border">
                {pending.map((inv) => (
                  <InvitationRow
                    key={inv.id}
                    invitation={inv}
                    appOrigin={env.appUrl}
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      ) : null}

      {canInvite ? <InviteDrawer emailReady={emailReady} /> : null}
    </div>
  );
}
