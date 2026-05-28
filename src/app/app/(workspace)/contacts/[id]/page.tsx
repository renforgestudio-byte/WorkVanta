import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { CrmActivityLog } from "@/components/crm/crm-activity-log";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getContactDetail,
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions, pickOne } from "@/components/crm/crm-detail-helpers";

export const metadata = { title: "Contact" };

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const record = (await getContactDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        first_name: string | null;
        last_name: string | null;
        email: string | null;
        phone: string | null;
        title: string | null;
        source: string | null;
        tags: string[] | null;
        notes: string | null;
        companies: { id: string; name: string } | { id: string; name: string }[] | null;
      }
    | null;
  if (!record) notFound();
  const company = pickOne(record.companies);

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "contact", id),
    listInternalNotes(ctx.workspace.id, "contact", id),
    listCrmActivities(ctx.workspace.id, "contact", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/contacts/${id}`;
  const name = [record.first_name, record.last_name].filter(Boolean).join(" ") || "Contact";

  return (
    <div className="space-y-6">
      <Link href="/app/contacts" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to contacts
      </Link>
      <PageHeader title={name} subtitle={record.title ?? undefined} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {record.email ? (
                  <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-muted" /><a href={`mailto:${record.email}`} className="text-brand-blue">{record.email}</a></div>
                ) : null}
                {record.phone ? (
                  <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-muted" /><span className="text-brand-ink">{record.phone}</span></div>
                ) : null}
                {company ? (
                  <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-brand-muted" /><Link href={`/app/companies/${company.id}`} className="text-brand-blue">{company.name}</Link></div>
                ) : null}
                {record.source ? (
                  <div><dt className="text-brand-muted">Source</dt><dd className="text-brand-ink">{record.source}</dd></div>
                ) : null}
              </dl>
              {record.tags && record.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1">
                  {record.tags.map((t) => <Badge key={t} tone="slate">{t}</Badge>)}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <CommentThread entityType="contact" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card><CardBody><CrmActivityLog entityType="contact" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="contact" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
