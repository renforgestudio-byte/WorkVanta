import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CmsStatusBadge } from "@/components/admin/status-pill";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminForm } from "@/components/admin/admin-form";
import { Field, TextArea, Select, Checkbox } from "@/components/ui/form-field";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getFormDetail } from "@/lib/services";
import { upsertForm, addFormField, deleteFormField } from "@/app/actions/forms";

export const metadata = { title: "Form builder" };

interface FormFieldRow {
  id: string;
  position: number;
  key: string;
  label: string;
  help_text: string | null;
  field_type: string;
  required: boolean;
}

export default async function FormDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireWorkspaceContext();
  const detail = await getFormDetail(ctx.workspace.id, id);
  if (!detail || !detail.form) notFound();
  const form = detail.form as {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    status: string;
    visibility: string;
    success_message: string | null;
  };
  const fields = detail.fields as FormFieldRow[];
  const submissions = detail.submissions as Array<{
    id: string;
    submitter_email: string | null;
    submitter_name: string | null;
    status: string;
    created_at: string;
  }>;

  return (
    <div className="space-y-6">
      <Link
        href="/app/forms"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to forms
      </Link>
      <PageHeader
        title={form.name}
        subtitle={`/${form.slug}`}
        actions={
          <>
            <CmsStatusBadge status={form.status} />
            <Badge tone={form.visibility === "public" ? "green" : "slate"}>
              {form.visibility}
            </Badge>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Fields */}
          <Card>
            <CardHeader title="Fields" subtitle={`${fields.length} field${fields.length === 1 ? "" : "s"}`} />
            <CardBody>
              {fields.length === 0 ? (
                <EmptyState title="No fields yet" description="Add fields below to build your form." />
              ) : (
                <ul className="divide-y divide-brand-border">
                  {fields.map((f) => (
                    <li key={f.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <div className="text-sm font-medium text-brand-ink">
                          {f.label}
                          {f.required ? <span className="ml-1 text-red-600">*</span> : null}
                        </div>
                        <div className="text-xs text-brand-muted">
                          <code>{f.key}</code> · {f.field_type}
                        </div>
                      </div>
                      <form action={async (fd) => { "use server"; await deleteFormField(fd); }}>
                        <input type="hidden" name="id" value={f.id} />
                        <input type="hidden" name="form_id" value={form.id} />
                        <button
                          type="submit"
                          aria-label="Delete field"
                          className="text-brand-muted hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Add field */}
          <Card>
            <CardHeader title="Add field" />
            <CardBody>
              <AdminForm action={addFormField} submitLabel="Add field">
                <input type="hidden" name="form_id" value={form.id} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field name="label" label="Label" required />
                  <Field
                    name="key"
                    label="Key"
                    required
                    hint="lowercase_with_underscores"
                  />
                </div>
                <Select
                  name="field_type"
                  label="Type"
                  options={[
                    { value: "text", label: "Text" },
                    { value: "textarea", label: "Long text" },
                    { value: "email", label: "Email" },
                    { value: "phone", label: "Phone" },
                    { value: "number", label: "Number" },
                    { value: "date", label: "Date" },
                    { value: "select", label: "Dropdown" },
                    { value: "checkbox", label: "Checkbox" },
                  ]}
                  defaultValue="text"
                />
                <Field
                  name="options_csv"
                  label="Dropdown options (comma-separated)"
                  hint="Only used for the Dropdown type."
                />
                <Field name="help_text" label="Help text (optional)" />
                <Checkbox name="required" label="Required field" />
              </AdminForm>
            </CardBody>
          </Card>

          {/* Submissions */}
          <Card>
            <CardHeader
              title="Submissions"
              subtitle={`${submissions.length} most recent`}
            />
            <CardBody>
              {submissions.length === 0 ? (
                <EmptyState
                  title="No submissions yet"
                  description="Submissions appear here once the form is published and receives entries."
                />
              ) : (
                <ul className="divide-y divide-brand-border">
                  {submissions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-brand-ink">
                          {s.submitter_name ?? s.submitter_email ?? "Anonymous"}
                        </span>
                        {s.submitter_email ? (
                          <span className="ml-2 text-xs text-brand-muted">
                            {s.submitter_email}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs text-brand-muted">
                        {new Date(s.created_at).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Settings */}
        <div>
          <Card>
            <CardHeader title="Form settings" />
            <CardBody>
              <AdminForm action={upsertForm} submitLabel="Save settings">
                <input type="hidden" name="id" value={form.id} />
                <Field name="name" label="Name" required defaultValue={form.name} />
                <Field name="slug" label="Slug" required defaultValue={form.slug} />
                <TextArea
                  name="description"
                  label="Description"
                  defaultValue={form.description ?? ""}
                />
                <Select
                  name="visibility"
                  label="Visibility"
                  options={[
                    { value: "internal", label: "Internal only" },
                    { value: "public", label: "Public (embeddable)" },
                    { value: "password_protected", label: "Password protected" },
                  ]}
                  defaultValue={form.visibility}
                />
                <Select
                  name="status"
                  label="Status"
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "published", label: "Published" },
                    { value: "archived", label: "Archived" },
                  ]}
                  defaultValue={form.status}
                />
                <TextArea
                  name="success_message"
                  label="Success message"
                  defaultValue={form.success_message ?? ""}
                />
              </AdminForm>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
