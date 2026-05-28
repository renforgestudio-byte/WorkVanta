import { NextResponse, type NextRequest } from "next/server";
import { env, isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/resend";
import { sendSms } from "@/lib/sms/twilio";

/**
 * Scheduled automation runner.
 *
 * Auth: caller must present the `Authorization: Bearer <secret>` header
 * matching `AUTOMATIONS_CRON_SECRET`. This lets you wire it to:
 *   - Vercel Cron Jobs / GitHub Actions / Supabase scheduled functions
 *   - Curl from any external scheduler
 *
 * Behavior: iterates all enabled rules whose `trigger_type` is time-based
 * (`schedule.daily`, `schedule.hourly`, `task.due_soon`, `client.renewal_30d`).
 * Each matched rule runs its `actions` JSON through the same dispatcher we
 * use for manual runs. Every run writes an `automation_logs` row.
 */
export const runtime = "nodejs";

interface AutomationAction {
  type: "send_email" | "send_sms" | "create_task" | "log";
  [key: string]: unknown;
}

interface RuleRow {
  id: string;
  workspace_id: string;
  trigger_type: string;
  trigger_config: Record<string, unknown> | null;
  actions: AutomationAction[] | null;
  last_run_at: string | null;
}

const TIME_TRIGGERS = new Set([
  "schedule.hourly",
  "schedule.daily",
  "task.due_soon",
  "client.renewal_30d",
]);

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase not configured" },
      { status: 503 }
    );
  }
  if (!env.automationsCronSecret) {
    return NextResponse.json(
      { error: "AUTOMATIONS_CRON_SECRET not set" },
      { status: 503 }
    );
  }

  const auth = request.headers.get("authorization") ?? "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (provided.length !== env.automationsCronSecret.length) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  // constant-time compare
  let mismatch = 0;
  for (let i = 0; i < provided.length; i++) {
    mismatch |= provided.charCodeAt(i) ^ env.automationsCronSecret.charCodeAt(i);
  }
  if (mismatch !== 0) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: rules } = await admin
    .from("automation_rules")
    .select("id,workspace_id,trigger_type,trigger_config,actions,last_run_at")
    .eq("enabled", true);

  const candidates = ((rules ?? []) as RuleRow[]).filter((r) =>
    TIME_TRIGGERS.has(r.trigger_type)
  );

  const summary: {
    ran: number;
    succeeded: number;
    failed: number;
    skipped: number;
  } = { ran: 0, succeeded: 0, failed: 0, skipped: 0 };

  for (const rule of candidates) {
    // Per-rule throttle: don't re-fire hourly rules more than once per hour
    const now = Date.now();
    if (rule.last_run_at) {
      const ms = new Date(rule.last_run_at).getTime();
      if (
        rule.trigger_type === "schedule.hourly" &&
        now - ms < 55 * 60 * 1000
      ) {
        summary.skipped += 1;
        continue;
      }
      if (
        rule.trigger_type === "schedule.daily" &&
        now - ms < 23 * 60 * 60 * 1000
      ) {
        summary.skipped += 1;
        continue;
      }
    }

    summary.ran += 1;
    const { data: log } = await admin
      .from("automation_logs")
      .insert({
        workspace_id: rule.workspace_id,
        rule_id: rule.id,
        status: "running",
        payload: { trigger: "cron", trigger_type: rule.trigger_type },
      })
      .select("id")
      .single<{ id: string }>();

    const results: string[] = [];
    let firstError: string | null = null;

    for (const raw of rule.actions ?? []) {
      try {
        results.push(await dispatch(raw, rule.workspace_id, admin));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "action_failed";
        firstError = firstError ?? msg;
        results.push(`error: ${msg}`);
      }
    }

    await admin
      .from("automation_logs")
      .update({
        status: firstError ? "failed" : "succeeded",
        payload: {
          trigger: "cron",
          trigger_type: rule.trigger_type,
          results,
        },
        error: firstError,
      })
      .eq("id", log!.id);

    await admin
      .from("automation_rules")
      .update({ last_run_at: new Date().toISOString() })
      .eq("id", rule.id);

    if (firstError) summary.failed += 1;
    else summary.succeeded += 1;
  }

  return NextResponse.json({ ok: true, summary });
}

async function dispatch(
  action: AutomationAction,
  workspaceId: string,
  admin: ReturnType<typeof createAdminClient>
): Promise<string> {
  switch (action.type) {
    case "send_email": {
      const r = await sendEmail({
        to: action.to as string,
        subject: action.subject as string,
        html: action.body_html as string,
      });
      return r.skipped ? `email skipped: ${r.reason}` : `email sent: ${r.id}`;
    }
    case "send_sms": {
      const r = await sendSms({
        to: action.to as string,
        body: action.body as string,
      });
      return r.skipped ? `sms skipped: ${r.reason}` : `sms sent: ${r.sid}`;
    }
    case "create_task": {
      await admin.from("tasks").insert({
        workspace_id: workspaceId,
        title: action.title as string,
        priority: (action.priority as string) ?? "medium",
        status: "todo",
      });
      return "task created";
    }
    case "log":
      return `logged: ${action.message as string}`;
    default:
      return `skipped: unknown action type`;
  }
}
