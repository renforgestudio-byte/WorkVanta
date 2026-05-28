import { ShieldCheck, Lock, KeyRound, FileLock2 } from "lucide-react";

const ITEMS = [
  {
    icon: ShieldCheck,
    title: "Row-level security",
    body: "Every workspace-owned table is RLS-enforced — no shared tenancy reads.",
  },
  {
    icon: KeyRound,
    title: "RBAC roles",
    body: "Owner, admin, manager, member, viewer — least-privilege by default.",
  },
  {
    icon: Lock,
    title: "Encrypted in transit",
    body: "TLS everywhere. Service-role keys never reach the browser.",
  },
  {
    icon: FileLock2,
    title: "Audit logs",
    body: "All sensitive actions write to immutable audit logs.",
  },
];

export default function SecurityMarketingPage() {
  return (
    <div className="container max-w-4xl py-20">
      <h1 className="text-4xl font-semibold text-brand-deep">Security</h1>
      <p className="mt-3 text-lg text-brand-muted">
        WorkVanta is built with workspace isolation, role-based access, and
        comprehensive audit logging at its foundation.
      </p>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {ITEMS.map((i) => (
          <div key={i.title} className="card p-6">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <i.icon className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold text-brand-deep">{i.title}</h3>
            <p className="mt-1.5 text-sm text-brand-muted">{i.body}</p>
          </div>
        ))}
      </div>
      <p className="mt-10 text-xs text-amber-700">
        SOC 2, HIPAA, and other certifications: Requires legal/compliance
        review. WorkVanta does not yet claim any certification.
      </p>
    </div>
  );
}
