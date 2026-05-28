import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpenCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  getSopDetail,
  getSopInstanceSteps,
} from "@/lib/services";
import { AddStepForm } from "@/components/sops/add-step-form";
import { InstanceStepRow } from "@/components/sops/instance-step-row";
import {
  PublishSopButton,
  RemoveStepButton,
  StartInstanceButton,
} from "@/components/sops/sop-actions";

interface InstanceProfile {
  full_name: string | null;
  avatar_url: string | null;
  email: string;
}

interface InstanceRow {
  id: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  assigned_to: string | null;
  profiles: InstanceProfile | InstanceProfile[] | null;
}

export default async function SopDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ instance?: string }>;
}) {
  const { id } = await params;
  const { instance: activeInstanceId } = await searchParams;
  const ctx = await requireWorkspaceContext();
  const detail = await getSopDetail(ctx.workspace.id, id);
  if (!detail) notFound();
  const { sop, steps, instances } = detail;
  const stepCount = steps.length;

  const activeInstance =
    activeInstanceId && instances.some((i) => (i as { id: string }).id === activeInstanceId)
      ? activeInstanceId
      : (instances[0] as { id: string } | undefined)?.id;
  const instanceSteps = activeInstance
    ? await getSopInstanceSteps(ctx.workspace.id, activeInstance)
    : [];
  const completedCount = instanceSteps.filter((s) => s.completed).length;

  return (
    <div className="space-y-6">
      <Link
        href="/app/sops"
        className="inline-flex items-center gap-1 text-sm text-brand-blue"
      >
        <ArrowLeft className="h-4 w-4" />
        All SOPs
      </Link>

      <PageHeader
        title={sop.title as string}
        subtitle={(sop.description as string) ?? "Standard operating procedure"}
        actions={
          <div className="flex items-center gap-2">
            <PublishSopButton
              sopId={sop.id as string}
              isPublished={sop.status === "published"}
            />
            {stepCount > 0 ? <StartInstanceButton sopId={sop.id as string} /> : null}
          </div>
        }
      />

      <div className="flex items-center gap-2 text-sm">
        <StatusBadge status={(sop.status as string) ?? "draft"} />
        {sop.category ? <Badge tone="violet">{sop.category as string}</Badge> : null}
        <Badge tone="slate">Version {String(sop.version ?? 1)}</Badge>
        <span className="text-brand-muted">{stepCount} steps</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Steps" subtitle="Ordered checklist that drives each run." />
            <CardBody>
              {stepCount === 0 ? (
                <EmptyState
                  icon={<BookOpenCheck className="h-5 w-5" />}
                  title="No steps yet"
                  description="Add the steps your team should follow for this SOP."
                />
              ) : (
                <ol className="space-y-2">
                  {steps.map((step, idx) => (
                    <li
                      key={step.id as string}
                      className="flex items-start justify-between gap-3 rounded-lg border border-brand-border bg-white p-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-brand-deep">
                          {idx + 1}. {step.title as string}
                        </div>
                        {step.description ? (
                          <div className="text-xs text-brand-muted">
                            {step.description as string}
                          </div>
                        ) : null}
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-brand-muted">
                          {step.required ? (
                            <Badge tone="amber">Required</Badge>
                          ) : (
                            <Badge tone="slate">Optional</Badge>
                          )}
                          {step.estimated_minutes ? (
                            <span>~{step.estimated_minutes as number} min</span>
                          ) : null}
                        </div>
                      </div>
                      <RemoveStepButton stepId={step.id as string} />
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Add step" />
            <CardBody>
              <AddStepForm sopId={sop.id as string} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Active run"
              subtitle={
                activeInstance
                  ? `${completedCount}/${instanceSteps.length} steps completed`
                  : "No active run"
              }
            />
            <CardBody>
              {activeInstance ? (
                instanceSteps.length === 0 ? (
                  <p className="text-sm text-brand-muted">
                    This run has no steps — the SOP had none when it started.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {instanceSteps.map((row) => (
                      <InstanceStepRow
                        key={row.id}
                        instanceStepId={row.id}
                        position={row.step.position ?? 0}
                        title={row.step.title}
                        description={row.step.description}
                        required={row.step.required}
                        completed={row.completed}
                      />
                    ))}
                  </ul>
                )
              ) : (
                <p className="text-sm text-brand-muted">
                  Click <strong>Run SOP</strong> to start the first instance.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recent runs" />
            <CardBody>
              {instances.length === 0 ? (
                <p className="text-sm text-brand-muted">No runs yet.</p>
              ) : (
                <ul className="divide-y divide-brand-border">
                  {(instances as InstanceRow[]).map((inst) => {
                    const p = Array.isArray(inst.profiles)
                      ? inst.profiles[0]
                      : inst.profiles;
                    return (
                      <li
                        key={inst.id}
                        className="flex items-center justify-between py-2 text-sm"
                      >
                        <Link
                          href={`/app/sops/${sop.id}?instance=${inst.id}`}
                          className="flex items-center gap-2 hover:text-brand-blue"
                        >
                          {p ? (
                            <Avatar
                              name={p.full_name ?? p.email}
                              src={p.avatar_url}
                              size="xs"
                            />
                          ) : null}
                          <span>
                            {inst.started_at
                              ? new Date(inst.started_at).toLocaleString()
                              : "—"}
                          </span>
                        </Link>
                        <StatusBadge status={inst.status} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
