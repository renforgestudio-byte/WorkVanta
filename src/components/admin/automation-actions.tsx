"use client";

import { useState, useTransition } from "react";
import { Loader2, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  runAutomationAction,
  toggleAutomationAction,
} from "@/app/actions/automations";

interface Props {
  ruleId: string;
  enabled: boolean;
  canManage: boolean;
}

export function AutomationActions({ ruleId, enabled, canManage }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError(null);
    startTransition(async () => {
      const res = await toggleAutomationAction({
        rule_id: ruleId,
        enabled: !enabled,
      });
      if (res?.error) setError(res.error);
    });
  }

  function run() {
    setError(null);
    startTransition(async () => {
      const res = await runAutomationAction(ruleId);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={!canManage || pending}
        className="text-xs font-medium text-brand-blue hover:underline disabled:opacity-50"
      >
        {enabled ? "Disable" : "Enable"}
      </button>
      <button
        type="button"
        onClick={run}
        disabled={!enabled || pending}
        className="inline-flex h-7 items-center gap-1 rounded-md border border-brand-border px-2 text-xs hover:bg-brand-subtle disabled:opacity-50"
        title={enabled ? "Run now" : "Enable to run"}
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Play className="h-3 w-3" />
        )}
        Run
      </button>
      {error ? (
        <Badge tone="red" title={error}>
          Error
        </Badge>
      ) : null}
    </div>
  );
}
