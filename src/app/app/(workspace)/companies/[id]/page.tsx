import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, Mail, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { CrmActivityLog } from "@/components/crm/crm-activity-log";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getCompanyDetail,
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions } from "@/components/crm/crm-detail-helpers";

export const metadata = { title: "Company" };

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const record = (await getCompanyDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        name: string;
        industry: string | null;
        website: string | null;
        phone: string | null;
        email: string | null;
        address: string | null;
        city: string | null;
        state: string | null;
        country: string | null;
        size: string | null;
      }
    | null;
  if (!record) notFound();

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "company", id),
    listInternalNotes(ctx.workspace.id, "company", id),
    listCrmActivities(ctx.workspace.id, "company", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/companies/${id}`;
  const location = [record.city, record.state, record.country].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <Link href="/app/companies" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to companies
      </Link>
      <PageHeader title={record.name} subtitle={record.industry ?? undefined} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {record.website ? <div className="flex items-center gap-2"><Globe className="h-4 w-4 text-brand-muted" /><a href={record.website} target="_blank" rel="noreferrer" className="text-brand-blue">{record.website}</a></div> : null}
                {record.email ? <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-muted" /><a href={`mailto:${record.email}`} className="text-brand-blue">{record.email}</a></div> : null}
                {record.phone ? <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-muted" /><span className="text-brand-ink">{record.phone}</span></div> : null}
                {location ? <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-muted" /><span className="text-brand-ink">{location}</span></div> : null}
                {record.size ? <div><dt className="text-brand-muted">Size</dt><dd className="text-brand-ink">{record.size}</dd></div> : null}
              </dl>
            </CardBody>
          </Card>
          <Card><CardBody><CommentThread entityType="company" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} /></CardBody></Card>
        </div>
        <div className="space-y-6">
          <Card><CardBody><CrmActivityLog entityType="company" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="company" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
