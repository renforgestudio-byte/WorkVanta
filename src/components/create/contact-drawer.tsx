"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createContactAction } from "@/app/actions/entities";

export function ContactDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createContactAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="contact" title="New contact">
      <form action={action} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" name="first_name" required placeholder="Alex" />
          <Field label="Last name" name="last_name" placeholder="Rivera" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email" name="email" type="email" placeholder="alex@…" />
          <Field label="Phone" name="phone" placeholder="(555) 555-0100" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Title" name="title" placeholder="Broker" />
          <Field label="Source" name="source" placeholder="Referral, web, …" />
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create contact</SubmitButton>
      </form>
    </Drawer>
  );
}
