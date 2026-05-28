"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { acceptInviteAction } from "@/app/actions/invitations";

export function AcceptForm({
  token,
  inviteEmail,
  signedInEmail,
}: {
  token: string;
  inviteEmail: string;
  signedInEmail: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleAccept() {
    setError(null);
    startTransition(async () => {
      const res = await acceptInviteAction(token);
      if (res?.error) setError(res.error);
    });
  }

  const mismatch =
    inviteEmail.toLowerCase() !== signedInEmail.toLowerCase();

  return (
    <div className="mt-5 space-y-3">
      {mismatch ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          You&apos;re signed in as <strong>{signedInEmail}</strong>, but this
          invitation was sent to <strong>{inviteEmail}</strong>. Sign out and
          sign in with the invited email.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={handleAccept}
        disabled={pending || mismatch}
        className="btn-primary w-full"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Accept invitation
      </button>
    </div>
  );
}
