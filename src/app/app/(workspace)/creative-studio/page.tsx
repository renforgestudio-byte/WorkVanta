import Link from "next/link";
import { Wand2, ImageIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listCreativeProjects } from "@/lib/services";

type Project = {
  id: string;
  name: string;
  status: string | null;
  preview_url: string | null;
  created_at: string;
};

export default async function CreativeStudioPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listCreativeProjects(ctx.workspace.id)) as Project[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Creative Studio"
        subtitle="Generate on-brand social posts, flyers, and ad creative."
        actions={
          <Link
            href="/app/quick-create?type=creative"
            className="btn-primary h-9 px-4 text-sm"
          >
            New project
          </Link>
        }
      />

      <SetupRequiredState
        title="AI image generation not connected"
        description="Connect Canva, Adobe Express, or OpenAI to enable creative automation. Until then, projects can still be created and managed manually."
        cta="Open Integrations →"
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Wand2 className="h-5 w-5" />}
          title="No creative projects yet"
          description="Start a project from your brand profile, a template, or upload assets to remix."
          action={
            <Link
              href="/app/quick-create?type=creative"
              className="btn-primary"
            >
              Start project
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <Card key={p.id}>
              <CardHeader
                title={p.name}
                action={<StatusBadge status={p.status ?? "draft"} />}
              />
              <CardBody>
                {p.preview_url ? (
                  <img
                    src={p.preview_url}
                    alt={p.name}
                    className="aspect-video w-full rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-brand-border text-brand-muted">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                )}
                <div className="mt-3 text-xs text-brand-muted">
                  Created {new Date(p.created_at).toLocaleDateString()}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
