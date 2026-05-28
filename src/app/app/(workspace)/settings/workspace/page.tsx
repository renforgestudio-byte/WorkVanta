import { PageHeader } from "@/components/ui/page-header";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { PermissionDeniedState } from "@/components/ui/error-state";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { updateWorkspaceSettings } from "@/app/actions/settings";

export const metadata = { title: "Workspace settings" };

const INDUSTRIES = [
  { value: "real_estate", label: "Real Estate" },
  { value: "contractor", label: "Contractor / Field Service" },
  { value: "local_business", label: "Local Business" },
  { value: "healthcare", label: "Clinic / Healthcare" },
  { value: "other", label: "Other" },
];

export default async function WorkspaceSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const canEdit = hasPermission(ctx.role, "workspace.update");

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Workspace name, branding, and industry." />
      <SettingsSubnav />
      {!canEdit ? (
        <PermissionDeniedState description="Only workspace owners and admins can edit workspace settings." />
      ) : (
        <div className="card max-w-2xl p-6">
          <form
            action={async (fd) => {
              "use server";
              await updateWorkspaceSettings(fd);
            }}
            className="space-y-4"
          >
            <Field name="name" label="Workspace name" required defaultValue={ctx.workspace.name} />
            <Field
              name="brand_color"
              label="Brand color"
              type="text"
              defaultValue={ctx.workspace.brand_color ?? ""}
              hint="Hex color, e.g. #2563EB. Used across your workspace UI accents."
            />
            <Select
              name="industry"
              label="Industry"
              options={INDUSTRIES}
              defaultValue={ctx.workspace.industry}
              hint="Drives which vertical modules are preselected."
            />
            <div className="flex justify-end border-t border-brand-border pt-4">
              <SubmitButton pendingLabel="Saving…">Save workspace</SubmitButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
