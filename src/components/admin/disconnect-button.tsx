"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { disconnectIntegrationAction } from "@/app/actions/admin";

interface Props {
  integrationId: string;
  providerName: string;
}

export function DisconnectButton({ integrationId, providerName }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function disconnect() {
    if (!confirm(`Disconnect ${providerName}?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await disconnectIntegrationAction(integrationId);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={disconnect}
        disabled={pending}
        className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="inline h-3 w-3 animate-spin" />
        ) : (
          "Disconnect"
        )}
      </button>
      {error ? (
        <p className="mt-2 rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </>
  );
}
