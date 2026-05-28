import Link from "next/link";
import { Activity, CalendarClock, Mail, MessageSquare, Phone, StickyNote } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCrmActivities } from "@/lib/services";

export const metadata = { title: "CRM Activities" };

interface ActivityRow {
  id: string;
  entity_type: string;
  entity_id: string;
  activity_type: string;
  subject: string;
  body: string | null;
  outcome: string | null;
  occurred_at: string;
  actor_name: string | null;
}

const ICONS: Record<string, typeof Activity> = {
  call: Phone,
  email: Mail,
  meeting: CalendarClock,
  sms: MessageSquare,
  note: StickyNote,
};

const ENTITY_HREF: Record<string, string> = {
  lead: "/app/leads",
  deal: "/app/deals",
  contact: "/app/contacts",
  company: "/app/companies",
  client: "/app/clients",
};

export default async function CrmActivitiesPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCrmActivities(ctx.workspace.id, undefined, undefined, 150)) as ActivityRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM Activities"
        subtitle="Every logged call, email, and meeting across your CRM."
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="No activities logged yet"
          description="Log calls, emails, and meetings from any lead, deal, contact, company, or client."
        />
      ) : (
        <div className="card divide-y divide-brand-border">
          {rows.map((a) => {
            const Icon = ICONS[a.activity_type] ?? Activity;
            const base = ENTITY_HREF[a.entity_type];
            return (
              <div key={a.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-brand-deep">{a.subject}</span>
                    <Badge tone="slate">{a.activity_type}</Badge>
                    {base ? (
                      <Link href={`${base}/${a.entity_id}`} className="text-xs text-brand-blue hover:underline">
                        view {a.entity_type}
                      </Link>
                    ) : null}
                  </div>
                  {a.body ? <p className="mt-0.5 text-sm text-brand-muted">{a.body}</p> : null}
                  <p className="mt-0.5 text-xs text-brand-muted">
                    {a.actor_name ?? "Someone"} · {new Date(a.occurred_at).toLocaleString()}
                    {a.outcome ? ` · ${a.outcome}` : ""}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
