"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Error boundary for every workspace route. Catches render/data-loading
 * failures (e.g. a transient database outage) from any child page and shows an
 * honest, recoverable state instead of Next.js's raw unhandled-error overlay.
 * It does NOT fabricate data — it tells the user the data couldn't load and
 * offers a retry.
 */
export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[workspace error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center px-4">
      <div className="card w-full max-w-md p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-brand-deep">
          We couldn&apos;t load this page
        </h2>
        <p className="mt-1 text-sm text-brand-muted">
          Something went wrong reaching your data. This is usually temporary —
          try again in a moment.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={reset} className="btn-primary">
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <a href="/app" className="btn-secondary">
            Back to dashboard
          </a>
        </div>
      </div>
    </div>
  );
}
