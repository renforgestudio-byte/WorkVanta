import { ShieldCheck, KeyRound, History, Lock } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export default async function ProfileSecurityPage() {
  await requireWorkspaceContext();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Security"
        subtitle="Two-factor, sessions, and connected accounts for your user."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader
            title="Authentication"
            action={<Badge tone="green">Enabled</Badge>}
          />
          <CardBody>
            <p className="text-sm text-brand-muted">
              Email + password authentication, magic links, and OAuth providers
              run through Supabase Auth.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Two-factor (2FA)"
            action={<Badge tone="amber">Requires setup</Badge>}
          />
          <CardBody>
            <p className="text-sm text-brand-muted">
              2FA is supported by Supabase Auth but not yet enrolled. Enable it
              per-user from your auth provider.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Audit logs"
            action={<History className="h-4 w-4 text-brand-blue" />}
          />
          <CardBody>
            <p className="text-sm text-brand-muted">
              All sensitive actions write to <code>audit_logs</code>. Exports
              are available on Enterprise.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="RLS isolation"
            action={<Lock className="h-4 w-4 text-emerald-700" />}
          />
          <CardBody>
            <p className="text-sm text-brand-muted">
              Every workspace-owned table is RLS-enforced. See
              <code> supabase/migrations/</code> for the policies.
            </p>
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader
          title="Sessions"
          subtitle="Active sessions for your account"
          action={<KeyRound className="h-4 w-4 text-brand-blue" />}
        />
        <CardBody>
          <p className="text-sm text-brand-muted">
            Supabase manages session cookies. Sign out from{" "}
            <a className="text-brand-blue" href="/app/profile">
              Profile
            </a>{" "}
            to revoke your current session.
          </p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader
          title="Compliance"
          action={<ShieldCheck className="h-4 w-4 text-amber-600" />}
        />
        <CardBody>
          <p className="text-sm text-brand-muted">
            SOC 2, HIPAA, GDPR DPA, and other certifications:{" "}
            <strong>Requires legal/compliance review</strong>. WorkVanta does
            not currently claim any certification.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
