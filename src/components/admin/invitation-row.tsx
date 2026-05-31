"use client";

import { useState, useTransition } from "react";
import { Copy, Loader2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { revokeInvitationAction } from "@/app/actions/admin";

interface Props {
  invitation: {
    id: string;
    email: string;
    role: string;
    token: string;
    expires_at: string;
  };
  appOrigin: string;
}

export function InvitationRow({ invitation, appOrigin }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const link = `${appOrigin}/invite/${invitation.token}`;
  const expired = new Date(invitation.expires_at) < new Date();

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy this invitation link", link);
    }
  }

  function revoke() {
    if (!confirm(`Revoke invitation to ${invitation.email}?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await revokeInvitationAction(invitation.id);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <li className="space-y-1 py-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-medium text-brand-deep">{invitation.email}</div>
          <div className="text-xs text-brand-muted">
            Role <Badge tone="slate">{invitation.role}</Badge> ·{" "}
            {expired
              ? "Expired"
              : `Expires ${new Date(
                  invitation.expires_at
                ).toLocaleDateString()}`}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border px-2 text-xs text-brand-ink hover:bg-brand-subtle"
          >
            <Copy className="h-3 w-3" />
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={revoke}
            disabled={pending}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-brand-border text-red-600 hover:bg-red-50 disabled:opacity-50"
            aria-label="Revoke invitation"
            title="Revoke invitation"
          >
            {pending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <X className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </li>
  );
}
