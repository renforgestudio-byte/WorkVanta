"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createDealAction } from "@/app/actions/entities";

export function DealDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createDealAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer
      paramName="create"
      match="deal"
      title="New deal"
      description="Deals start at the first pipeline stage."
    >
      <form action={action} className="space-y-4">
        <Field
          label="Deal title"
          name="title"
          required
          placeholder="123 Main St — Listing Agreement"
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Value" name="value" type="number" min={0} step="100" />
          <Field label="Currency" name="currency" defaultValue="USD" />
        </div>
        <Field label="Expected close" name="expected_close_date" type="date" />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create deal</SubmitButton>
      </form>
    </Drawer>
  );
}
