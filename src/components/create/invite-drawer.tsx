"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { sendInviteAction } from "@/app/actions/invitations";

export function InviteDrawer({ emailReady }: { emailReady: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [emailed, setEmailed] = useState(false);

  async function action(formData: FormData) {
    setError(null);
    setInviteLink(null);
    setEmailed(false);
    const res = await sendInviteAction(formData);
    if (res?.error) {
      setError(res.error);
      return;
    }
    if (res?.ok && res.token) {
      setInviteLink(`${window.location.origin}/invite/${res.token}`);
      setEmailed(Boolean(res.emailed));
    }
  }

  return (
    <Drawer
      paramName="create"
      match="invite"
      title="Invite a teammate"
      description={
        emailReady
          ? "We'll email the invitation. You can also copy the link manually."
          : "Email provider not connected. We'll generate a link you can share manually."
      }
    >
      <form action={action} className="space-y-4">
        <Field
          label="Email"
          name="email"
          type="email"
          required
          placeholder="teammate@company.com"
        />
        <Select
          label="Role"
          name="role"
          defaultValue="member"
          options={[
            { value: "admin", label: "Admin" },
            { value: "manager", label: "Manager" },
            { value: "member", label: "Member" },
            { value: "viewer", label: "Viewer" },
          ]}
        />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        ) : null}
        {inviteLink ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
            <div className="font-medium text-emerald-900">
              Invitation created
            </div>
            <div className="mt-1 text-xs text-emerald-900/80">
              {emailed
                ? "Email sent. You can also share this link directly."
                : "Email provider not configured — share this link with the teammate:"}
            </div>
            <code className="mt-2 block break-all rounded bg-brand-surface px-2 py-1.5 text-xs text-brand-deep">
              {inviteLink}
            </code>
          </div>
        ) : null}
        <SubmitButton pendingLabel="Sending…">Send invitation</SubmitButton>
      </form>
    </Drawer>
  );
}
