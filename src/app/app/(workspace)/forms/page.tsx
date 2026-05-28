import Link from "next/link";
import { FormInput } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listForms } from "@/lib/services";
import { upsertForm } from "@/app/actions/forms";

export const metadata = { title: "Forms" };

interface FormRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  visibility: string;
  created_at: string;
}

export default async function FormsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  await searchParams;
  const ctx = await requireWorkspaceContext();
  const rows = (await listForms(ctx.workspace.id)) as FormRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Forms"
        subtitle="Build embeddable forms — contact, intake, lead capture. Public forms power the marketing site's contact block."
        actions={
          <a href="?new=1" className="btn-primary h-9 px-3 text-sm">
            New form
          </a>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<FormInput className="h-5 w-5" />}
          title="No forms yet"
          description="Create a form (e.g. slug 'contact') to power the public contact block, or build internal intake forms."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((f) => (
            <Link
              key={f.id}
              href={`/app/forms/${f.id}`}
              className="card p-5 transition-colors hover:border-brand-blue/40"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-brand-deep">{f.name}</h3>
                <CmsStatusBadge status={f.status} />
              </div>
              <code className="mt-1 block text-xs text-brand-muted">/{f.slug}</code>
              {f.description ? (
                <p className="mt-2 line-clamp-2 text-sm text-brand-muted">
                  {f.description}
                </p>
              ) : null}
              <div className="mt-3">
                <Badge tone={f.visibility === "public" ? "green" : "slate"}>
                  {f.visibility}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      )}

      <AdminDrawer match="1" paramName="new" title="New form" width="md">
        <AdminForm action={upsertForm} submitLabel="Create form">
          <Field name="name" label="Form name" required />
          <Field
            name="slug"
            label="Slug"
            required
            hint="Lowercase + dashes. Use 'contact' to power the public contact block."
          />
          <TextArea name="description" label="Description" />
          <Select
            name="visibility"
            label="Visibility"
            options={[
              { value: "internal", label: "Internal only" },
              { value: "public", label: "Public (embeddable)" },
              { value: "password_protected", label: "Password protected" },
            ]}
            defaultValue="internal"
          />
          <Select
            name="status"
            label="Status"
            options={[
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
            ]}
            defaultValue="draft"
          />
          <TextArea
            name="success_message"
            label="Success message"
            hint="Shown after a successful submission."
          />
        </AdminForm>
      </AdminDrawer>
    </div>
  );
}
