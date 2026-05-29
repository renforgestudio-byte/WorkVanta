import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { InternalNoteBox } from "@/components/shared/internal-note-box";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getPatientDetail } from "@/lib/services/verticals";
import { listInternalNotes } from "@/lib/services";
import { recordPhiAccess } from "@/app/actions/phi";

export const metadata = { title: "Patient" };

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const detail = await getPatientDetail(ctx.workspace.id, id);
  if (!detail) notFound();

  // Audit every PHI record view (HIPAA access log).
  await recordPhiAccess({ patientId: id, entityType: "patient", entityId: id });

  const p = detail.patient as Record<string, unknown> & {
    first_name: string;
    last_name: string;
    mrn: string | null;
    date_of_birth: string | null;
    sex: string | null;
    phone: string | null;
    email: string | null;
    status: string;
  };
  const notes = await listInternalNotes(ctx.workspace.id, "patient", id);
  const revalidate = `/app/healthcare/patients/${id}`;

  return (
    <div className="space-y-2">
      <Link href="/app/healthcare/patients" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to patients
      </Link>
      <PageHeader
        title={`${p.last_name}, ${p.first_name}`}
        subtitle={p.mrn ? `MRN ${p.mrn}` : undefined}
        actions={<Badge tone={p.status === "active" ? "green" : "slate"}>{p.status}</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Demographics" />
            <CardBody>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-brand-muted">DOB</dt><dd className="text-brand-ink">{p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString() : "—"}</dd></div>
                <div><dt className="text-brand-muted">Sex</dt><dd className="text-brand-ink">{p.sex ?? "—"}</dd></div>
                <div><dt className="text-brand-muted">Phone</dt><dd className="text-brand-ink">{p.phone ?? "—"}</dd></div>
                <div><dt className="text-brand-muted">Email</dt><dd className="text-brand-ink">{p.email ?? "—"}</dd></div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`Encounters (${detail.encounters.length})`} />
            <CardBody>
              {detail.encounters.length === 0 ? <p className="text-sm text-brand-muted">No encounters.</p> : (
                <ul className="divide-y divide-brand-border">
                  {(detail.encounters as Array<{ id: string; encounter_type: string; status: string; chief_complaint: string | null; occurred_at: string }>).map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-brand-ink">{e.chief_complaint ?? e.encounter_type}</span>
                      <span className="flex items-center gap-2"><Badge tone={e.status === "signed" ? "green" : "slate"}>{e.status}</Badge><span className="text-xs text-brand-muted">{new Date(e.occurred_at).toLocaleDateString()}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`Medications (${detail.prescriptions.length})`} />
            <CardBody>
              {detail.prescriptions.length === 0 ? <p className="text-sm text-brand-muted">No active prescriptions.</p> : (
                <ul className="divide-y divide-brand-border">
                  {(detail.prescriptions as Array<{ id: string; medication: string; dosage: string | null; status: string }>).map((rx) => (
                    <li key={rx.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-brand-ink">{rx.medication} {rx.dosage ? `· ${rx.dosage}` : ""}</span>
                      <Badge tone={rx.status === "active" ? "green" : "slate"}>{rx.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title={`Care plans (${detail.carePlans.length})`} />
            <CardBody>
              {detail.carePlans.length === 0 ? <p className="text-sm text-brand-muted">No care plans.</p> : (
                <ul className="space-y-2">
                  {(detail.carePlans as Array<{ id: string; title: string; status: string }>).map((cp) => (
                    <li key={cp.id} className="flex items-center justify-between text-sm">
                      <span className="text-brand-ink">{cp.title}</span>
                      <Badge tone={cp.status === "active" ? "green" : "slate"}>{cp.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={`Labs (${detail.labResults.length})`} />
            <CardBody>
              {detail.labResults.length === 0 ? <p className="text-sm text-brand-muted">No lab results.</p> : (
                <ul className="space-y-2">
                  {(detail.labResults as Array<{ id: string; panel_name: string; status: string }>).map((l) => (
                    <li key={l.id} className="flex items-center justify-between text-sm">
                      <span className="text-brand-ink">{l.panel_name}</span>
                      <Badge tone={l.status === "abnormal" ? "red" : l.status === "resulted" || l.status === "reviewed" ? "green" : "slate"}>{l.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
          <InternalNoteBox entityType="patient" entityId={id} initialNotes={notes} currentUserId={ctx.user.id} revalidatePath={revalidate} />
        </div>
      </div>
    </div>
  );
}
