import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { CrmActivityLog } from "@/components/crm/crm-activity-log";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getLeadDetail,
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions, pickOne } from "@/components/crm/crm-detail-helpers";
import { convertLead } from "@/app/actions/crm-ops";

export const metadata = { title: "Lead" };

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const record = (await getLeadDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        source: string | null;
        status: string;
        score: number | null;
        estimated_value: number | null;
        notes: string | null;
        converted_at: string | null;
        contacts: { id: string; first_name: string | null; last_name: string | null; email: string | null; phone: string | null } | { id: string; first_name: string | null; last_name: string | null; email: string | null; phone: string | null }[] | null;
        profiles: { full_name: string | null } | { full_name: string | null }[] | null;
      }
    | null;
  if (!record) notFound();
  const contact = pickOne(record.contacts);
  const owner = pickOne(record.profiles);
  const contactName = contact ? [contact.first_name, contact.last_name].filter(Boolean).join(" ") || contact.email : "Lead";

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "lead", id),
    listInternalNotes(ctx.workspace.id, "lead", id),
    listCrmActivities(ctx.workspace.id, "lead", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/leads/${id}`;
  const converted = Boolean(record.converted_at);

  return (
    <div className="space-y-6">
      <Link href="/app/leads" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to leads
      </Link>
      <PageHeader
        title={contactName ?? "Lead"}
        actions={
          <>
            <StatusBadge status={record.status} />
            {converted ? <Badge tone="green">Converted</Badge> : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Lead details" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {contact?.email ? <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-muted" /><span className="text-brand-ink">{contact.email}</span></div> : null}
                {contact?.phone ? <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-muted" /><span className="text-brand-ink">{contact.phone}</span></div> : null}
                <div><dt className="text-brand-muted">Source</dt><dd className="text-brand-ink">{record.source ?? "—"}</dd></div>
                <div><dt className="text-brand-muted">Score</dt><dd className="text-brand-ink">{record.score ?? 0}</dd></div>
                <div><dt className="text-brand-muted">Est. value</dt><dd className="text-brand-ink">{formatCurrency(record.estimated_value ?? 0)}</dd></div>
                <div><dt className="text-brand-muted">Owner</dt><dd className="text-brand-ink">{owner?.full_name ?? "Unassigned"}</dd></div>
              </dl>
            </CardBody>
          </Card>

          {!converted ? (
            <Card>
              <CardHeader title="Convert lead" subtitle="Create a client (and optionally open a deal) from this lead." />
              <CardBody>
                <form action={async (fd) => { "use server"; await convertLead(fd); }} className="space-y-3">
                  <input type="hidden" name="lead_id" value={id} />
                  <Field name="client_name" label="Client name" required defaultValue={contactName ?? ""} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field name="deal_title" label="Deal title (optional)" hint="Leave blank to skip creating a deal." />
                    <Field name="deal_value" label="Deal value" type="number" defaultValue={String(record.estimated_value ?? 0)} />
                  </div>
                  <div className="flex justify-end">
                    <SubmitButton pendingLabel="Converting…"><UserPlus className="h-4 w-4" /> Convert to client</SubmitButton>
                  </div>
                </form>
              </CardBody>
            </Card>
          ) : null}

          <Card><CardBody><CommentThread entityType="lead" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} /></CardBody></Card>
        </div>

        <div className="space-y-6">
          <Card><CardBody><CrmActivityLog entityType="lead" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="lead" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
