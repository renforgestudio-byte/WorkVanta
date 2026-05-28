"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextArea } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createLeadAction } from "@/app/actions/entities";

export function LeadDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createLeadAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer
      paramName="create"
      match="lead"
      title="New lead"
      description="Capture a prospect — contact details are saved automatically."
    >
      <form action={action} className="space-y-4">
        <Field label="Full name" name="name" required placeholder="Alex Rivera" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email" name="email" type="email" placeholder="alex@…" />
          <Field label="Phone" name="phone" placeholder="(555) 555-0100" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Source" name="source" placeholder="Website, referral, …" />
          <Select
            label="Status"
            name="status"
            defaultValue="new"
            options={[
              { value: "new", label: "New" },
              { value: "contacted", label: "Contacted" },
              { value: "qualified", label: "Qualified" },
              { value: "unqualified", label: "Unqualified" },
              { value: "converted", label: "Converted" },
            ]}
          />
        </div>
        <Field
          label="Estimated value (USD)"
          name="estimated_value"
          type="number"
          min={0}
          step="100"
          placeholder="0"
        />
        <TextArea label="Notes" name="notes" placeholder="Anything we should know about this lead?" />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create lead</SubmitButton>
      </form>
    </Drawer>
  );
}
