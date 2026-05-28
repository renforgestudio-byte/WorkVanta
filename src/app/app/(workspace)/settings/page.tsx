import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export default async function SettingsPage() {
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
        title="Settings"
        subtitle={`General workspace settings for ${ctx.workspace.name}.`}
      />

      <SettingsSubnav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Workspace details"
            subtitle="Branding and identity"
          />
          <CardBody>
            <form
              className="grid gap-4 sm:grid-cols-2"
              action="/api/workspace"
              method="post"
            >
              <Field label="Name" name="name" defaultValue={ctx.workspace.name} />
              <Field
                label="Slug"
                name="slug"
                defaultValue={ctx.workspace.slug}
                disabled
              />
              <Field
                label="Industry"
                name="industry"
                defaultValue={ctx.workspace.industry}
                disabled
              />
              <Field
                label="Brand color"
                name="brand_color"
                placeholder="#5B2BFF"
                defaultValue={ctx.workspace.brand_color ?? ""}
              />
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary">
                  Save changes
                </button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Owner" />
          <CardBody>
            <div className="text-sm">
              <div className="font-medium text-brand-deep">
                {ctx.user.fullName ?? ctx.user.email}
              </div>
              <div className="text-brand-muted">{ctx.user.email}</div>
              <Badge tone="violet" className="mt-2 inline-flex">
                {ctx.role}
              </Badge>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={`Members (${members.length})`}
          subtitle="Invite teammates and manage roles."
          action={
            canInvite ? (
              <Link
                href="/app/settings?create=invite"
                className="text-sm font-medium text-brand-blue"
              >
                Invite member →
              </Link>
            ) : null
          }
        />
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

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  disabled,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-brand-ink">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        className="input"
      />
    </div>
  );
}
