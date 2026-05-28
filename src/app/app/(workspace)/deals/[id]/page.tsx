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
  getDealDetail,
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions, pickOne } from "@/components/crm/crm-detail-helpers";

export const metadata = { title: "Deal" };

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const record = (await getDealDetail(ctx.workspace.id, id)) as
    | {
        id: string;
        title: string;
        value: number | null;
        currency: string | null;
        status: string;
        expected_close_date: string | null;
        pipeline_stages: { name: string | null; color: string | null } | { name: string | null; color: string | null }[] | null;
        companies: { name: string } | { name: string }[] | null;
        contacts: { first_name: string | null; last_name: string | null } | { first_name: string | null; last_name: string | null }[] | null;
        profiles: { full_name: string | null } | { full_name: string | null }[] | null;
      }
    | null;
  if (!record) notFound();
  const stage = pickOne(record.pipeline_stages);
  const company = pickOne(record.companies);
  const contact = pickOne(record.contacts);
  const owner = pickOne(record.profiles);

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "deal", id),
    listInternalNotes(ctx.workspace.id, "deal", id),
    listCrmActivities(ctx.workspace.id, "deal", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/deals/${id}`;

  return (
    <div className="space-y-6">
      <Link href="/app/pipeline" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to pipeline
      </Link>
      <PageHeader
        title={record.title}
        actions={
          <>
            {stage?.name ? <Badge tone="blue">{stage.name}</Badge> : null}
            <Badge tone={record.status === "won" ? "green" : record.status === "lost" ? "red" : "slate"}>{record.status}</Badge>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Deal details" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-brand-muted">Value</dt><dd className="text-xl font-semibold text-brand-deep">{formatCurrency(record.value ?? 0)}</dd></div>
                {record.expected_close_date ? <div><dt className="text-brand-muted">Expected close</dt><dd className="text-brand-ink">{new Date(record.expected_close_date).toLocaleDateString()}</dd></div> : null}
                {company ? <div><dt className="text-brand-muted">Company</dt><dd className="text-brand-ink">{company.name}</dd></div> : null}
                {contact ? <div><dt className="text-brand-muted">Contact</dt><dd className="text-brand-ink">{[contact.first_name, contact.last_name].filter(Boolean).join(" ")}</dd></div> : null}
                <div><dt className="text-brand-muted">Owner</dt><dd className="text-brand-ink">{owner?.full_name ?? "Unassigned"}</dd></div>
              </dl>
            </CardBody>
          </Card>
          <Card><CardBody><CommentThread entityType="deal" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} /></CardBody></Card>
        </div>
        <div className="space-y-6">
          <Card><CardBody><CrmActivityLog entityType="deal" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="deal" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
