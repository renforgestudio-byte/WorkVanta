"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createCompanyAction } from "@/app/actions/entities";

export function CompanyDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createCompanyAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="company" title="New company">
      <form action={action} className="space-y-4">
        <Field label="Company name" name="name" required placeholder="Acme Realty" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Industry" name="industry" placeholder="Real estate" />
          <Field label="Website" name="website" type="url" placeholder="https://" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone" name="phone" />
          <Field label="City" name="city" />
        </div>
        <Field label="State / region" name="state" />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create company</SubmitButton>
      </form>
    </Drawer>
  );
}
