import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { CrmActivityLog } from "@/components/crm/crm-activity-log";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getClientDetail,
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions, pickOne } from "@/components/crm/crm-detail-helpers";

export const metadata = { title: "Client" };

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const record = (await getClientDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        name: string;
        status: string | null;
        health: string | null;
        account_value: number | null;
        renewal_date: string | null;
        companies: { name: string } | { name: string }[] | null;
        contacts: { first_name: string | null; last_name: string | null; email: string | null } | { first_name: string | null; last_name: string | null; email: string | null }[] | null;
      }
    | null;
  if (!record) notFound();
  const company = pickOne(record.companies);
  const contact = pickOne(record.contacts);

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "client", id),
    listInternalNotes(ctx.workspace.id, "client", id),
    listCrmActivities(ctx.workspace.id, "client", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/clients/${id}`;

  return (
    <div className="space-y-6">
      <Link href="/app/clients" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to clients
      </Link>
      <PageHeader
        title={record.name}
        actions={
          <>
            <Badge tone={record.status === "active" ? "green" : "slate"}>{record.status ?? "—"}</Badge>
            <Badge tone={record.health === "good" ? "green" : record.health === "at_risk" ? "amber" : "red"}>{record.health ?? "—"}</Badge>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Account" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-brand-muted">Account value</dt><dd className="text-brand-ink">{formatCurrency(record.account_value ?? 0)}</dd></div>
                {record.renewal_date ? <div><dt className="text-brand-muted">Renewal</dt><dd className="text-brand-ink">{new Date(record.renewal_date).toLocaleDateString()}</dd></div> : null}
                {company ? <div><dt className="text-brand-muted">Company</dt><dd className="text-brand-ink">{company.name}</dd></div> : null}
                {contact ? <div><dt className="text-brand-muted">Primary contact</dt><dd className="text-brand-ink">{[contact.first_name, contact.last_name].filter(Boolean).join(" ") || contact.email}</dd></div> : null}
              </dl>
            </CardBody>
          </Card>
          <Card><CardBody><CommentThread entityType="client" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} /></CardBody></Card>
        </div>
        <div className="space-y-6">
          <Card><CardBody><CrmActivityLog entityType="client" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="client" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
