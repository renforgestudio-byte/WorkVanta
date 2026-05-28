"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createEventAction } from "@/app/actions/entities";

export function EventDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createEventAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="event" title="New calendar event">
      <form action={action} className="space-y-4">
        <Field label="Title" name="title" required placeholder="Property tour with…" />
        <Select
          label="Type"
          name="event_type"
          defaultValue="meeting"
          options={[
            { value: "meeting", label: "Meeting" },
            { value: "call", label: "Call" },
            { value: "task", label: "Task" },
            { value: "event", label: "Event" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" name="start_at" type="datetime-local" required />
          <Field label="Ends" name="end_at" type="datetime-local" required />
        </div>
        <Field label="Location" name="location" placeholder="Office, address, …" />
        <Field label="Meeting URL" name="meeting_url" type="url" placeholder="https://" />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create event</SubmitButton>
      </form>
    </Drawer>
  );
}
