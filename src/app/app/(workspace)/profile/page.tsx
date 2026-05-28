import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { SignOutButton } from "./signout-button";

export default async function ProfilePage() {
  const ctx = await requireWorkspaceContext();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        subtitle="Manage your personal information, preferences, and security."
        actions={<SignOutButton />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Account" />
          <CardBody>
            <div className="flex flex-col items-center gap-3 text-center">
              <Avatar
                name={ctx.user.fullName ?? ctx.user.email}
                src={ctx.user.avatarUrl}
                size="lg"
              />
              <div>
                <div className="font-semibold text-brand-deep">
                  {ctx.user.fullName ?? ctx.user.email}
                </div>
                <div className="text-sm text-brand-muted">{ctx.user.email}</div>
              </div>
              <Badge tone="violet">{ctx.role}</Badge>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Personal information"
            subtitle="Update your name, contact, and preferences."
          />
          <CardBody>
            <form className="grid gap-4 sm:grid-cols-2" action="/api/profile" method="post">
              <Field label="Full name" name="full_name" defaultValue={ctx.user.fullName ?? ""} />
              <Field label="Email" name="email" defaultValue={ctx.user.email} disabled />
              <Field label="Phone" name="phone" placeholder="(555) 555-0100" />
              <Field label="Timezone" name="timezone" placeholder="UTC" />
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary">
                  Save changes
                </button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Workspace"
          subtitle="You are signed in to this workspace."
        />
        <CardBody>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Stat label="Workspace" value={ctx.workspace.name} />
            <Stat
              label="Industry"
              value={ctx.workspace.industry.replace(/_/g, " ")}
            />
            <Stat label="Your role" value={ctx.role} />
          </dl>
        </CardBody>
      </Card>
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

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-brand-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-brand-deep">{value}</dd>
    </div>
  );
}
