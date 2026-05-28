"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextArea } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createSopAction } from "@/app/actions/entities";

export function SopDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createSopAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="sop" title="New SOP">
      <form action={action} className="space-y-4">
        <Field label="Title" name="title" required placeholder="Closing checklist" />
        <TextArea label="Description" name="description" placeholder="What does this SOP cover?" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" name="category" placeholder="Listings, Operations, …" />
          <Select
            label="Status"
            name="status"
            defaultValue="draft"
            options={[
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "archived", label: "Archived" },
            ]}
          />
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create SOP</SubmitButton>
      </form>
    </Drawer>
  );
}
