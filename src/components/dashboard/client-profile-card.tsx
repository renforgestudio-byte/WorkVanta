import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatCurrency } from "@/lib/utils";

export interface DashboardClientProfile {
  id: string;
  name: string;
  status: string | null;
  health: string | null;
  account_value: number | string | null;
  renewal_date: string | null;
  company: { name: string | null } | null;
  contact: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    title: string | null;
  } | null;
}

export function DashboardClientProfileCard({
  client,
}: {
  client: DashboardClientProfile;
}) {
  const contactName = [client.contact?.first_name, client.contact?.last_name]
    .filter(Boolean)
    .join(" ");
  const healthColor =
    client.health === "good" || client.health === "excellent"
      ? "bg-emerald-50 text-emerald-700"
      : client.health === "at_risk"
        ? "bg-red-50 text-red-700"
        : "bg-blue-50 text-brand-blue";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Avatar name={client.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-brand-deep">
            {client.name}
          </div>
          <div className="truncate text-sm text-brand-muted">
            {client.company?.name ?? "Direct account"}
          </div>
        </div>
        <span
          className={`rounded-full px-2 py-1 text-[11px] font-semibold capitalize ${healthColor}`}
        >
          {client.health ?? "good"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <MiniDatum
          label="Account value"
          value={formatCurrency(Number(client.account_value ?? 0))}
        />
        <MiniDatum
          label="Renewal"
          value={
            client.renewal_date
              ? new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                }).format(new Date(client.renewal_date))
              : "Not set"
          }
        />
      </div>
      <div className="rounded-xl border border-brand-border bg-brand-subtle/80 p-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
          Primary contact
        </div>
        <div className="mt-1 truncate text-sm font-semibold text-brand-deep">
          {contactName || "No contact assigned"}
        </div>
        <div className="truncate text-xs text-brand-muted">
          {client.contact?.title ??
            client.contact?.email ??
            "Add contact detail"}
        </div>
      </div>
      <Link
        href={`/app/crm/clients/${client.id}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue"
      >
        Open profile <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function MiniDatum({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-brand-border bg-brand-subtle/80 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
        {label}
      </div>
      <div className="mt-1 truncate text-sm font-semibold text-brand-deep">
        {value}
      </div>
    </div>
  );
}
