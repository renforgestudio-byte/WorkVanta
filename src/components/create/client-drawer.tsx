"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createClientAction } from "@/app/actions/entities";

export function ClientDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createClientAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="client" title="New client">
      <form action={action} className="space-y-4">
        <Field label="Client name" name="name" required placeholder="Acme Holdings" />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Status"
            name="status"
            defaultValue="active"
            options={[
              { value: "active", label: "Active" },
              { value: "paused", label: "Paused" },
              { value: "churned", label: "Churned" },
            ]}
          />
          <Select
            label="Health"
            name="health"
            defaultValue="good"
            options={[
              { value: "good", label: "Good" },
              { value: "at_risk", label: "At risk" },
              { value: "critical", label: "Critical" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Account value (USD)"
            name="account_value"
            type="number"
            min={0}
            step="100"
          />
          <Field label="Renewal date" name="renewal_date" type="date" />
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create client</SubmitButton>
      </form>
    </Drawer>
  );
}
