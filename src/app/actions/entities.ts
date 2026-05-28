"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

type ActionResult = { error?: string; ok?: true };

async function withContext<T>(
  fn: (
    ctx: Awaited<ReturnType<typeof requireWorkspaceContext>>,
    supabase: Awaited<ReturnType<typeof createServerClient>>
  ) => Promise<T>
): Promise<T | ActionResult> {
  if (!supabaseConfigured()) {
    return { error: "Supabase is not configured." } as ActionResult;
  }
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  return fn(ctx, supabase);
}

function asString(v: FormDataEntryValue | null) {
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length === 0 ? null : trimmed;
}
function asNumber(v: FormDataEntryValue | null) {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
function asDate(v: FormDataEntryValue | null) {
  const s = asString(v);
  if (!s) return null;
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

// LEAD ────────────────────────────────────────────────────────────────────────
const leadSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  source: z.string().max(60).nullable().optional(),
  status: z.enum(["new", "contacted", "qualified", "unqualified", "converted"]).default("new"),
  estimated_value: z.number().min(0).max(1_000_000_000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export async function createLeadAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const name = asString(formData.get("name")) ?? "";
    const parsed = leadSchema.safeParse({
      name,
      email: asString(formData.get("email")),
      phone: asString(formData.get("phone")),
      source: asString(formData.get("source")),
      status: asString(formData.get("status")) ?? "new",
      estimated_value: asNumber(formData.get("estimated_value")),
      notes: asString(formData.get("notes")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const [first, ...rest] = parsed.data.name.split(/\s+/);
    const { data: contact, error: contactErr } = await supabase
      .from("contacts")
      .insert({
        workspace_id: ctx.workspace.id,
        first_name: first,
        last_name: rest.join(" ") || null,
        email: parsed.data.email,
        phone: parsed.data.phone,
        source: parsed.data.source,
        created_by: ctx.user.id,
      })
      .select("id")
      .single();
    if (contactErr || !contact) {
      return { error: contactErr?.message ?? "Could not create contact." };
    }

    const { error } = await supabase.from("leads").insert({
      workspace_id: ctx.workspace.id,
      contact_id: contact.id,
      source: parsed.data.source,
      status: parsed.data.status,
      estimated_value: parsed.data.estimated_value ?? 0,
      notes: parsed.data.notes,
      created_by: ctx.user.id,
    });
    if (error) return { error: error.message };

    revalidatePath("/app/leads");
    revalidatePath("/app/crm");
    redirect("/app/leads");
  });
}

// CONTACT ───────────────────────────────────────────────────────────────────
const contactSchema = z.object({
  first_name: z.string().min(1).max(80),
  last_name: z.string().max(80).nullable().optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  title: z.string().max(80).nullable().optional(),
  source: z.string().max(80).nullable().optional(),
});

export async function createContactAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = contactSchema.safeParse({
      first_name: asString(formData.get("first_name")) ?? "",
      last_name: asString(formData.get("last_name")),
      email: asString(formData.get("email")),
      phone: asString(formData.get("phone")),
      title: asString(formData.get("title")),
      source: asString(formData.get("source")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("contacts").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/contacts");
    revalidatePath("/app/crm");
    redirect("/app/contacts");
  });
}

// COMPANY ────────────────────────────────────────────────────────────────────
const companySchema = z.object({
  name: z.string().min(1).max(160),
  industry: z.string().max(80).nullable().optional(),
  website: z.string().max(200).nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  city: z.string().max(80).nullable().optional(),
  state: z.string().max(80).nullable().optional(),
});

export async function createCompanyAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = companySchema.safeParse({
      name: asString(formData.get("name")) ?? "",
      industry: asString(formData.get("industry")),
      website: asString(formData.get("website")),
      phone: asString(formData.get("phone")),
      city: asString(formData.get("city")),
      state: asString(formData.get("state")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("companies").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/companies");
    redirect("/app/companies");
  });
}

// CLIENT ─────────────────────────────────────────────────────────────────────
const clientSchema = z.object({
  name: z.string().min(1).max(160),
  status: z.string().max(40).optional(),
  health: z.string().max(40).optional(),
  account_value: z.number().min(0).nullable().optional(),
  renewal_date: z.string().nullable().optional(),
});

export async function createClientAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = clientSchema.safeParse({
      name: asString(formData.get("name")) ?? "",
      status: asString(formData.get("status")) ?? "active",
      health: asString(formData.get("health")) ?? "good",
      account_value: asNumber(formData.get("account_value")),
      renewal_date: asString(formData.get("renewal_date")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("clients").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
      account_value: parsed.data.account_value ?? 0,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/clients");
    redirect("/app/clients");
  });
}

// TASK ──────────────────────────────────────────────────────────────────────
const taskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).nullable().optional(),
  status: z.enum(["todo", "in_progress", "in_review", "completed", "blocked", "cancelled"]).default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  project: z.string().max(80).nullable().optional(),
  due_date: z.string().nullable().optional(),
});

export async function createTaskAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = taskSchema.safeParse({
      title: asString(formData.get("title")) ?? "",
      description: asString(formData.get("description")),
      status: asString(formData.get("status")) ?? "todo",
      priority: asString(formData.get("priority")) ?? "medium",
      project: asString(formData.get("project")),
      due_date: asDate(formData.get("due_date")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("tasks").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      assignee_id: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/tasks");
    revalidatePath("/app");
    redirect("/app/tasks");
  });
}

// DEAL ──────────────────────────────────────────────────────────────────────
const dealSchema = z.object({
  title: z.string().min(1).max(160),
  value: z.number().min(0).nullable().optional(),
  currency: z.string().max(8).optional(),
  expected_close_date: z.string().nullable().optional(),
});

export async function createDealAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = dealSchema.safeParse({
      title: asString(formData.get("title")) ?? "",
      value: asNumber(formData.get("value")),
      currency: asString(formData.get("currency")) ?? "USD",
      expected_close_date: asString(formData.get("expected_close_date")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    // Default pipeline + first stage
    const { data: pipelines } = await supabase
      .from("pipelines")
      .select("id,is_default")
      .eq("workspace_id", ctx.workspace.id);
    const defaultPipeline =
      (pipelines ?? []).find((p) => p.is_default) ?? pipelines?.[0];
    if (!defaultPipeline) {
      return { error: "No pipeline configured. Re-run onboarding to create one." };
    }
    const { data: stages } = await supabase
      .from("pipeline_stages")
      .select("id,position")
      .eq("pipeline_id", defaultPipeline.id)
      .order("position", { ascending: true });
    const stage_id = (stages ?? [])[0]?.id ?? null;

    const { error } = await supabase.from("deals").insert({
      workspace_id: ctx.workspace.id,
      pipeline_id: defaultPipeline.id,
      stage_id,
      title: parsed.data.title,
      value: parsed.data.value ?? 0,
      currency: parsed.data.currency,
      status: "open",
      expected_close_date: parsed.data.expected_close_date,
      owner_id: ctx.user.id,
      created_by: ctx.user.id,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/pipeline");
    redirect("/app/pipeline");
  });
}

// EVENT ─────────────────────────────────────────────────────────────────────
const eventSchema = z.object({
  title: z.string().min(1).max(200),
  event_type: z.enum(["event", "meeting", "call", "task"]).default("event"),
  start_at: z.string(),
  end_at: z.string(),
  location: z.string().max(200).nullable().optional(),
  meeting_url: z.string().max(400).nullable().optional(),
});

export async function createEventAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const start = asDate(formData.get("start_at"));
    const end =
      asDate(formData.get("end_at")) ??
      (start ? new Date(new Date(start).getTime() + 30 * 60 * 1000).toISOString() : null);

    const parsed = eventSchema.safeParse({
      title: asString(formData.get("title")) ?? "",
      event_type: asString(formData.get("event_type")) ?? "event",
      start_at: start ?? "",
      end_at: end ?? "",
      location: asString(formData.get("location")),
      meeting_url: asString(formData.get("meeting_url")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("calendar_events").insert({
      workspace_id: ctx.workspace.id,
      organizer_id: ctx.user.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/calendar");
    revalidatePath("/app/meetings");
    redirect("/app/calendar");
  });
}

// TIME ENTRY ───────────────────────────────────────────────────────────────
const timesheetSchema = z.object({
  date: z.string(),
  hours: z.number().min(0).max(24),
  project: z.string().max(80).nullable().optional(),
  description: z.string().max(2000).nullable().optional(),
  billable: z.boolean().default(true),
});

export async function createTimesheetAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = timesheetSchema.safeParse({
      date: asString(formData.get("date")) ?? "",
      hours: asNumber(formData.get("hours")) ?? 0,
      project: asString(formData.get("project")),
      description: asString(formData.get("description")),
      billable: formData.get("billable") === "on" || formData.get("billable") === "true",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("timesheets").insert({
      workspace_id: ctx.workspace.id,
      user_id: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/timesheets");
    redirect("/app/timesheets");
  });
}

// SOP ──────────────────────────────────────────────────────────────────────
const sopSchema = z.object({
  title: z.string().min(1).max(160),
  description: z.string().max(2000).nullable().optional(),
  category: z.string().max(80).nullable().optional(),
  status: z.string().max(40).optional(),
});

export async function createSopAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = sopSchema.safeParse({
      title: asString(formData.get("title")) ?? "",
      description: asString(formData.get("description")),
      category: asString(formData.get("category")),
      status: asString(formData.get("status")) ?? "draft",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("sops").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      owner_id: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/sops");
    redirect("/app/sops");
  });
}

// CAMPAIGN ──────────────────────────────────────────────────────────────────
const campaignSchema = z.object({
  name: z.string().min(1).max(160),
  channel: z.enum(["email", "sms", "whatsapp", "ads", "social"]).default("email"),
  status: z.string().max(40).optional(),
});

export async function createCampaignAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = campaignSchema.safeParse({
      name: asString(formData.get("name")) ?? "",
      channel: asString(formData.get("channel")) ?? "email",
      status: asString(formData.get("status")) ?? "draft",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("campaigns").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/campaigns");
    redirect("/app/campaigns");
  });
}

// AUTOMATION ────────────────────────────────────────────────────────────────
const automationSchema = z.object({
  name: z.string().min(1).max(160),
  trigger_type: z.string().min(1).max(80),
  enabled: z.boolean().default(false),
});

export async function createAutomationAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = automationSchema.safeParse({
      name: asString(formData.get("name")) ?? "",
      trigger_type: asString(formData.get("trigger_type")) ?? "",
      enabled:
        formData.get("enabled") === "on" || formData.get("enabled") === "true",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("automation_rules").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/automations");
    redirect("/app/automations");
  });
}

// MEETING ───────────────────────────────────────────────────────────────────
const meetingSchema = z.object({
  title: z.string().min(1).max(200),
  scheduled_at: z.string(),
  duration_minutes: z.number().int().min(5).max(8 * 60),
  meeting_url: z.string().max(400).nullable().optional(),
});

export async function createMeetingAction(formData: FormData): Promise<ActionResult> {
  return withContext(async (ctx, supabase) => {
    const parsed = meetingSchema.safeParse({
      title: asString(formData.get("title")) ?? "",
      scheduled_at: asDate(formData.get("scheduled_at")) ?? "",
      duration_minutes: asNumber(formData.get("duration_minutes")) ?? 30,
      meeting_url: asString(formData.get("meeting_url")),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { error } = await supabase.from("meetings").insert({
      workspace_id: ctx.workspace.id,
      created_by: ctx.user.id,
      ...parsed.data,
    });
    if (error) return { error: error.message };
    revalidatePath("/app/meetings");
    revalidatePath("/app/calendar");
    redirect("/app/meetings");
  });
}
