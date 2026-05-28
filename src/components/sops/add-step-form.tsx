"use client";

import { useState } from "react";
import { Field, Checkbox, TextArea } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { addSopStepAction } from "@/app/actions/sops";

export function AddStepForm({ sopId }: { sopId: string }) {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    formData.set("sop_id", sopId);
    const res = await addSopStepAction(formData);
    if (res?.error) setError(res.error);
  }
  return (
    <form action={action} className="space-y-3">
      <Field label="Step title" name="title" required placeholder="Verify identity" />
      <TextArea
        label="Description"
        name="description"
        placeholder="Optional detail or instructions"
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Estimated minutes"
          name="estimated_minutes"
          type="number"
          min={0}
          step={5}
          placeholder="15"
        />
        <Checkbox label="Required" name="required" defaultChecked />
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <SubmitButton pendingLabel="Adding…">Add step</SubmitButton>
    </form>
  );
}
