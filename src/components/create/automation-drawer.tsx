"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Checkbox, Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createAutomationAction } from "@/app/actions/entities";

export function AutomationDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createAutomationAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="automation" title="New automation">
      <form action={action} className="space-y-4">
        <Field label="Name" name="name" required placeholder="New lead → assign owner" />
        <Select
          label="Trigger"
          name="trigger_type"
          defaultValue="lead.created"
          options={[
            { value: "lead.created", label: "Lead created" },
            { value: "deal.stage_changed", label: "Deal stage changed" },
            { value: "task.due_soon", label: "Task due soon" },
            { value: "client.renewal_30d", label: "Client renewal in 30 days" },
            { value: "form.submitted", label: "Form submitted" },
          ]}
        />
        <Checkbox label="Enable immediately" name="enabled" />
        <p className="text-xs text-amber-700">
          Action runners depend on connected channels (email, SMS, Slack).
        </p>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create automation</SubmitButton>
      </form>
    </Drawer>
  );
}
