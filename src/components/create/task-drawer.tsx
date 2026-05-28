"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextArea } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createTaskAction } from "@/app/actions/entities";

export function TaskDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createTaskAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="task" title="New task">
      <form action={action} className="space-y-4">
        <Field label="Title" name="title" required placeholder="Follow up with…" />
        <TextArea label="Description" name="description" placeholder="Optional context" />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Status"
            name="status"
            defaultValue="todo"
            options={[
              { value: "todo", label: "To do" },
              { value: "in_progress", label: "In progress" },
              { value: "in_review", label: "In review" },
              { value: "completed", label: "Completed" },
              { value: "blocked", label: "Blocked" },
            ]}
          />
          <Select
            label="Priority"
            name="priority"
            defaultValue="medium"
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
              { value: "urgent", label: "Urgent" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Project" name="project" placeholder="Optional" />
          <Field label="Due date" name="due_date" type="date" />
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create task</SubmitButton>
      </form>
    </Drawer>
  );
}
