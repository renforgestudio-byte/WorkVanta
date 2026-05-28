"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createMeetingAction } from "@/app/actions/entities";

export function MeetingDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createMeetingAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="meeting" title="New meeting">
      <form action={action} className="space-y-4">
        <Field label="Title" name="title" required placeholder="Walkthrough with client" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Scheduled at" name="scheduled_at" type="datetime-local" required />
          <Field
            label="Duration (minutes)"
            name="duration_minutes"
            type="number"
            min={5}
            max={480}
            defaultValue={30}
          />
        </div>
        <Field label="Meeting URL" name="meeting_url" type="url" placeholder="https://" />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Schedule meeting</SubmitButton>
      </form>
    </Drawer>
  );
}
