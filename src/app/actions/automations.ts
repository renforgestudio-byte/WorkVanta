"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendEmail } from "@/lib/email/resend";
import { sendSms } from "@/lib/sms/twilio";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type Result = { error?: string; ok?: true; runId?: string };

const actionSchema = z.union([
  z.object({
    type: z.literal("send_email"),
    to: z.string().email(),
    subject: z.string().min(1).max(200),
    body_html: z.string().min(1),
  }),
  z.object({
    type: z.literal("send_sms"),
    to: z.string().min(4).max(40),
    body: z.string().min(1).max(1600),
  }),
  z.object({
    type: z.literal("create_task"),
    title: z.string().min(1).max(200),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  }),
  z.object({
    type: z.literal("log"),
    message: z.string().min(1).max(500),
  }),
]);

type AutomationAction = z.infer<typeof actionSchema>;

interface AutomationRuleRow {
  workspace_id: string;
  actions: AutomationAction[] | null;
  enabled: boolean;
}

export async function runAutomationAction(ruleId: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin" && ctx.role !== "manager") {
    return { error: "Only owners, admins, and managers can run automations." };
  }
  const supabase = await createServerClient();

  const { data: rule } = await supabase
    .from("automation_rules")
    .select("workspace_id,actions,enabled")
    .eq("id", ruleId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle<AutomationRuleRow>();

  if (!rule) return { error: "Automation not found." };
  if (!rule.enabled) {
    return { error: "Automation is disabled. Enable it before running." };
  }

  const { data: log } = await supabase
    .from("automation_logs")
    .insert({
      workspace_id: ctx.workspace.id,
      rule_id: ruleId,
      status: "running",
      payload: { trigger: "manual", actor: ctx.user.id },
    })
    .select("id")
    .single<{ id: string }>();

  const actions = Array.isArray(rule.actions) ? rule.actions : [];
  const results: string[] = [];
  let firstError: string | null = null;

  for (const raw of actions) {
    const parsed = actionSchema.safeParse(raw);
    if (!parsed.success) {
      firstError = `Invalid action: ${parsed.error.issues[0]?.message ?? "schema"}`;
      results.push(`skipped: ${firstError}`);
      continue;
    }
    try {
      const r = await executeAction(parsed.data, ctx.workspace.id);
      results.push(r);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "action_failed";
      firstError = firstError ?? msg;
      results.push(`error: ${msg}`);
    }
  }

  await supabase
    .from("automation_logs")
    .update({
      status: firstError ? "failed" : "succeeded",
      payload: { trigger: "manual", actor: ctx.user.id, results },
      error: firstError,
    })
    .eq("id", log!.id);

  await supabase
    .from("automation_rules")
    .update({ last_run_at: new Date().toISOString() })
    .eq("id", ruleId);

  revalidatePath("/app/automations");
  return firstError ? { error: firstError, runId: log!.id } : { ok: true, runId: log!.id };
}

async function executeAction(
  action: AutomationAction,
  workspaceId: string
): Promise<string> {
  switch (action.type) {
    case "send_email": {
      const r = await sendEmail({
        to: action.to,
        subject: action.subject,
        html: action.body_html,
      });
      return r.skipped ? `email skipped: ${r.reason}` : `email sent: ${r.id}`;
    }
    case "send_sms": {
      const r = await sendSms({ to: action.to, body: action.body });
      return r.skipped ? `sms skipped: ${r.reason}` : `sms sent: ${r.sid}`;
    }
    case "create_task": {
      const supabase = await createServerClient();
      await supabase.from("tasks").insert({
        workspace_id: workspaceId,
        title: action.title,
        priority: action.priority,
        status: "todo",
      });
      return `task created`;
    }
    case "log":
      return `logged: ${action.message}`;
  }
}

export async function toggleAutomationAction(
  payload: { rule_id: string; enabled: boolean }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can toggle automations." };
  }
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("automation_rules")
    .update({ enabled: payload.enabled })
    .eq("id", payload.rule_id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  revalidatePath("/app/automations");
  return { ok: true };
}
