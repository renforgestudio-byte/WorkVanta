import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bed, Bath, Ruler, MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CommentThread } from "@/components/shared/comment-thread";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { CrmActivityLog } from "@/components/crm/crm-activity-log";
import { formatCurrency } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getPropertyDetail } from "@/lib/services/verticals";
import {
  listComments,
  listInternalNotes,
  listCrmActivities,
  getMembers,
} from "@/lib/services";
import { memberOptions } from "@/components/crm/crm-detail-helpers";

export const metadata = { title: "Property" };

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const detail = await getPropertyDetail(ctx.workspace.id, id);
  if (!detail) notFound();
  const p = detail.property as Record<string, unknown> & {
    name: string;
    property_type: string;
    status: string;
    address: string | null;
    city: string | null;
    state: string | null;
    beds: number | null;
    baths: number | null;
    square_feet: number | null;
    list_price: number | null;
    market_value: number | null;
  };

  const [comments, notes, activities, members] = await Promise.all([
    listComments(ctx.workspace.id, "property", id),
    listInternalNotes(ctx.workspace.id, "property", id),
    listCrmActivities(ctx.workspace.id, "company", id),
    getMembers(ctx.workspace.id),
  ]);
  const revalidate = `/app/properties/${id}`;
  const location = [p.address, p.city, p.state].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <Link href="/app/properties" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to properties
      </Link>
      <PageHeader
        title={p.name}
        actions={<Badge tone={p.status === "sold" ? "green" : "slate"}>{p.status.replace(/_/g, " ")}</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Overview" />
            <CardBody>
              {location ? (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-brand-ink">
                  <MapPin className="h-4 w-4 text-brand-muted" /> {location}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-4 text-sm text-brand-ink">
                {p.beds !== null ? <span className="inline-flex items-center gap-1"><Bed className="h-4 w-4 text-brand-muted" />{p.beds} beds</span> : null}
                {p.baths !== null ? <span className="inline-flex items-center gap-1"><Bath className="h-4 w-4 text-brand-muted" />{p.baths} baths</span> : null}
                {p.square_feet !== null ? <span className="inline-flex items-center gap-1"><Ruler className="h-4 w-4 text-brand-muted" />{p.square_feet?.toLocaleString()} sqft</span> : null}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div><div className="text-xs text-brand-muted">List price</div><div className="text-lg font-semibold text-brand-deep">{p.list_price ? formatCurrency(p.list_price) : "—"}</div></div>
                <div><div className="text-xs text-brand-muted">Market value</div><div className="text-lg font-semibold text-brand-deep">{p.market_value ? formatCurrency(p.market_value) : "—"}</div></div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`Units (${detail.units.length})`} />
            <CardBody>
              {detail.units.length === 0 ? <p className="text-sm text-brand-muted">No units recorded.</p> : (
                <ul className="divide-y divide-brand-border">
                  {(detail.units as Array<{ id: string; unit_number: string; status: string; market_rent: number | null }>).map((u) => (
                    <li key={u.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="font-medium text-brand-ink">Unit {u.unit_number}</span>
                      <span className="flex items-center gap-3">
                        <Badge tone={u.status === "occupied" ? "green" : u.status === "vacant" ? "amber" : "slate"}>{u.status}</Badge>
                        <span className="text-brand-muted">{u.market_rent ? formatCurrency(u.market_rent) + "/mo" : "—"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`Leases (${detail.leases.length})`} />
            <CardBody>
              {detail.leases.length === 0 ? <p className="text-sm text-brand-muted">No leases recorded.</p> : (
                <ul className="divide-y divide-brand-border">
                  {(detail.leases as Array<{ id: string; tenant_name: string | null; status: string; monthly_rent: number; end_date: string | null }>).map((l) => (
                    <li key={l.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="font-medium text-brand-ink">{l.tenant_name ?? "Tenant"}</span>
                      <span className="flex items-center gap-3">
                        <Badge tone={l.status === "active" ? "green" : "slate"}>{l.status}</Badge>
                        <span className="text-brand-muted">{formatCurrency(l.monthly_rent)}/mo</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card><CardBody><CommentThread entityType="property" entityId={id} members={memberOptions(members)} initialComments={comments} currentUserId={ctx.user.id} revalidatePath={revalidate} /></CardBody></Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title={`Maintenance (${detail.maintenance.length})`} />
            <CardBody>
              {detail.maintenance.length === 0 ? <p className="text-sm text-brand-muted">No open requests.</p> : (
                <ul className="space-y-2">
                  {(detail.maintenance as Array<{ id: string; title: string; status: string; priority: string }>).map((m) => (
                    <li key={m.id} className="flex items-center justify-between text-sm">
                      <span className="text-brand-ink">{m.title}</span>
                      <Badge tone={m.priority === "emergency" ? "red" : m.priority === "high" ? "amber" : "slate"}>{m.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
          <Card><CardBody><CrmActivityLog entityType="company" entityId={id} initialActivities={activities} revalidatePath={revalidate} /></CardBody></Card>
          <InternalNoteBox entityType="property" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
