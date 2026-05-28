"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createCampaignAction } from "@/app/actions/entities";

export function CampaignDrawer() {
  const [error, setError] = useState<string | null>(null);
  async function action(formData: FormData) {
    setError(null);
    const res = await createCampaignAction(formData);
    if (res && "error" in res && res.error) setError(res.error);
  }
  return (
    <Drawer paramName="create" match="campaign" title="New campaign">
      <form action={action} className="space-y-4">
        <Field label="Name" name="name" required placeholder="Spring open house" />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Channel"
            name="channel"
            defaultValue="email"
            options={[
              { value: "email", label: "Email" },
              { value: "sms", label: "SMS" },
              { value: "whatsapp", label: "WhatsApp" },
              { value: "ads", label: "Paid ads" },
              { value: "social", label: "Social" },
            ]}
          />
          <Select
            label="Status"
            name="status"
            defaultValue="draft"
            options={[
              { value: "draft", label: "Draft" },
              { value: "scheduled", label: "Scheduled" },
              { value: "paused", label: "Paused" },
            ]}
          />
        </div>
        <p className="text-xs text-amber-700">
          Sends require a connected email/SMS provider — campaigns are saved
          as drafts until then.
        </p>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}
        <SubmitButton pendingLabel="Saving…">Create campaign</SubmitButton>
      </form>
    </Drawer>
  );
}
