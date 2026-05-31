"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { scanBrandAction } from "@/app/actions/brand-scan";

export function BrandScanDrawer({ aiReady }: { aiReady: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function action(formData: FormData) {
    setError(null);
    setOk(false);
    const res = await scanBrandAction(formData);
    if (res && "error" in res && res.error) {
      setError(res.error);
      return;
    }
    setOk(true);
  }

  return (
    <Drawer
      paramName="create"
      match="brand-scan"
      title="Scan brand from URL"
      description={
        aiReady
          ? "We'll fetch the page and ask Claude to extract brand attributes."
          : "AI provider not connected — add ANTHROPIC_API_KEY to enable."
      }
    >
      <form action={action} className="space-y-4">
        <Field
          label="Website URL"
          name="url"
          type="url"
          required
          placeholder="https://yourcompany.com"
        />
        <p className="rounded-lg bg-brand-subtle px-3 py-2 text-xs text-brand-muted">
          <ScanLine className="mr-1 inline h-3 w-3" />
          Tokens used and USD cost are recorded in <code>ai_requests</code> for
          per-workspace usage tracking.
        </p>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        ) : null}
        {ok ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            Brand profile updated. Close this drawer to see the results.
          </p>
        ) : null}
        <SubmitButton pendingLabel="Scanning…">
          {aiReady ? "Scan brand" : "AI provider required"}
        </SubmitButton>
      </form>
    </Drawer>
  );
}
