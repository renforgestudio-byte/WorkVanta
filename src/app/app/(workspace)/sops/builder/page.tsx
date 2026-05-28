import Link from "next/link";
import { ArrowLeft, ListChecks } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Field, TextArea, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { createSopAction } from "@/app/actions/entities";

export const metadata = { title: "SOP Builder" };

const CATEGORIES = [
  { value: "onboarding", label: "Onboarding" },
  { value: "operations", label: "Operations" },
  { value: "sales", label: "Sales" },
  { value: "support", label: "Support" },
  { value: "compliance", label: "Compliance" },
  { value: "general", label: "General" },
];

export default async function SopBuilderPage() {
  await requireWorkspaceContext();

  return (
    <div className="space-y-6">
      <Link
        href="/app/sops"
        className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to SOPs
      </Link>

      <PageHeader
        title="SOP Builder"
        subtitle="Create a standard operating procedure, then add ordered steps."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <form
            action={async (fd) => {
              "use server";
              await createSopAction(fd);
            }}
            className="space-y-4"
          >
            <Field
              name="title"
              label="SOP title"
              required
              hint="e.g. New client onboarding, Listing intake, Patient discharge"
            />
            <TextArea
              name="description"
              label="Description"
              hint="What this procedure covers and when to use it."
            />
            <Select
              name="category"
              label="Category"
              options={CATEGORIES}
              defaultValue="general"
            />
            <div className="flex justify-end border-t border-brand-border pt-4">
              <SubmitButton pendingLabel="Creating…">Create SOP</SubmitButton>
            </div>
          </form>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-deep">
            <ListChecks className="h-4 w-4 text-brand-violet" />
            How it works
          </div>
          <ol className="mt-3 space-y-3 text-sm text-brand-muted">
            <li>
              <span className="font-medium text-brand-ink">1. Create the SOP</span>{" "}
              — give it a title, description, and category.
            </li>
            <li>
              <span className="font-medium text-brand-ink">2. Add steps</span> —
              on the SOP detail page, add ordered steps with optional time
              estimates.
            </li>
            <li>
              <span className="font-medium text-brand-ink">3. Publish</span> —
              publish the SOP so your team can run instances and track completion.
            </li>
            <li>
              <span className="font-medium text-brand-ink">4. Assign &amp; run</span>{" "}
              — start an instance assigned to a teammate; each step is checked off
              as work progresses.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
