"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Checkbox, Field, TextArea } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createTimesheetAction } from "@/app/actions/entities";

export function TimesheetDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createTimesheetAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="timesheet" title="Log time">
      <form action={action} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" name="date" type="date" required />
          <Field label="Hours" name="hours" type="number" min={0} max={24} step="0.25" required />
        </div>
        <Field label="Project" name="project" placeholder="Listing • Acme" />
        <TextArea label="Description" name="description" placeholder="What did you work on?" />
        <Checkbox label="Billable" name="billable" defaultChecked />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Log time</SubmitButton>
      </form>
    </Drawer>
  );
}
