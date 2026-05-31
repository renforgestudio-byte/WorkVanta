"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { assertPermission } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/auth/audit";
import {
  NOTIFICATION_CATEGORIES,
  channelFieldName,
} from "@/lib/notification-categories";

type Result = { ok?: true; error?: string };

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

const ProfileSchema = z.object({
  full_name: z.string().max(120).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  timezone: z.string().max(60).optional().nullable(),
  locale: z.string().max(20).optional().nullable(),
});

export async function updateProfile(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = ProfileSchema.safeParse({
    full_name: strOrNull(formData.get("full_name")),
    phone: strOrNull(formData.get("phone")),
    timezone: strOrNull(formData.get("timezone")),
    locale: strOrNull(formData.get("locale")),
  });
  if (!parsed.success) return { error: "Invalid input" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", ctx.user.id);
  if (error) return { error: error.message };
  revalidatePath("/app/settings/profile");
  revalidatePath("/app", "layout");
  return { ok: true };
}

const WorkspaceSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  brand_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #2563EB")
    .optional()
    .or(z.literal(""))
    .nullable(),
  industry: z
    .enum(["real_estate", "contractor", "local_business", "healthcare", "other"])
    .optional(),
});

export async function updateWorkspaceSettings(
  formData: FormData
): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "workspace.update");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = WorkspaceSchema.safeParse({
    name: formData.get("name"),
    brand_color: strOrNull(formData.get("brand_color")),
    industry: (formData.get("industry") as string) || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      brand_color: parsed.data.brand_color || null,
      ...(parsed.data.industry ? { industry: parsed.data.industry } : {}),
    })
    .eq("id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "workspace.update",
    resource: `workspace:${ctx.workspace.id}`,
    metadata: { name: parsed.data.name },
  });
  revalidatePath("/app/settings/workspace");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updateUserPreferences(
  formData: FormData
): Promise<Result> {
  const ctx = await requireWorkspaceContext();

  // Checkbox presence → boolean (unchecked switches are absent from FormData)
  const bool = (name: string) => formData.get(name) != null;
  const str = (name: string, fallback: string) =>
    strOrNull(formData.get(name)) ?? fallback;

  const payload: Record<string, unknown> = {
    user_id: ctx.user.id,
    theme: str("theme", "system"),
    email_notifications: bool("email_notifications"),
    inapp_notifications: bool("inapp_notifications"),
    sms_notifications: bool("sms_notifications"),
    quiet_hours_enabled: bool("quiet_hours_enabled"),
    quiet_hours_start: strOrNull(formData.get("quiet_hours_start")),
    quiet_hours_end: strOrNull(formData.get("quiet_hours_end")),
    notification_digest: str("notification_digest", "instant"),
    default_view: str("default_view", "list"),
    default_dashboard: str("default_dashboard", "dashboard"),
    items_per_page: parseInt(str("items_per_page", "25"), 10) || 25,
    date_format: str("date_format", "MM/DD/YYYY"),
    reduced_motion: bool("reduced_motion"),
    high_contrast: bool("high_contrast"),
    keyboard_shortcuts: bool("keyboard_shortcuts"),
    show_online_status: bool("show_online_status"),
    activity_visibility: bool("activity_visibility"),
    marketing_emails: bool("marketing_emails"),
  };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("user_preferences")
    .upsert(payload, { onConflict: "user_id" });
  if (error) return { error: error.message };

  revalidatePath("/app/settings/preferences");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updateNotificationPreferences(
  formData: FormData
): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const bool = (name: string) => formData.get(name) != null;
  const str = (name: string, fallback: string) =>
    strOrNull(formData.get(name)) ?? fallback;

  // Per-category channel matrix
  const notificationChannels: Record<
    string,
    { email: boolean; inapp: boolean; sms: boolean }
  > = {};
  for (const cat of NOTIFICATION_CATEGORIES) {
    notificationChannels[cat.key] = {
      email: bool(channelFieldName(cat.key, "email")),
      inapp: bool(channelFieldName(cat.key, "inapp")),
      sms: bool(channelFieldName(cat.key, "sms")),
    };
  }

  // Partial upsert — only notification-related columns, so theme / defaults /
  // accessibility set elsewhere are preserved on update.
  const payload = {
    user_id: ctx.user.id,
    notification_channels: notificationChannels,
    email_notifications: bool("email_notifications"),
    inapp_notifications: bool("inapp_notifications"),
    sms_notifications: bool("sms_notifications"),
    quiet_hours_enabled: bool("quiet_hours_enabled"),
    quiet_hours_start: strOrNull(formData.get("quiet_hours_start")),
    quiet_hours_end: strOrNull(formData.get("quiet_hours_end")),
    notification_digest: str("notification_digest", "instant"),
  };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("user_preferences")
    .upsert(payload, { onConflict: "user_id" });
  if (error) return { error: error.message };

  revalidatePath("/app/settings/notifications");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updateWorkspaceGeneralSettings(
  formData: FormData
): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "workspace.update");
  } catch (e) {
    return { error: (e as Error).message };
  }

  const bool = (name: string) => formData.get(name) != null;
  const str = (name: string, fallback: string) =>
    strOrNull(formData.get(name)) ?? fallback;

  const payload = {
    workspace_id: ctx.workspace.id,
    description: strOrNull(formData.get("description")),
    work_week: str("work_week", "mon_fri"),
    workday_start: str("workday_start", "09:00"),
    workday_end: str("workday_end", "17:00"),
    time_format: str("time_format", "12h"),
    week_starts_on: str("week_starts_on", "sunday"),
    timezone: str("timezone", "UTC"),
    currency: str("currency", "USD"),
    locale: str("locale", "en-US"),
    date_format: str("date_format", "MM/DD/YYYY"),
    allow_task_assignments: bool("allow_task_assignments"),
    require_task_due_dates: bool("require_task_due_dates"),
    enable_time_tracking: bool("enable_time_tracking"),
    enable_email_notifications: bool("enable_email_notifications"),
    enable_timesheets: bool("enable_timesheets"),
    allow_project_templates: bool("allow_project_templates"),
    auto_archive_completed: bool("auto_archive_completed"),
    restrict_client_visibility: bool("restrict_client_visibility"),
  };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("workspace_settings")
    .upsert(payload, { onConflict: "workspace_id" });
  if (error) return { error: error.message };

  // Workspace name lives on the workspaces row — update it when provided.
  const name = strOrNull(formData.get("name"));
  if (name && name.length <= 120) {
    await supabase.from("workspaces").update({ name }).eq("id", ctx.workspace.id);
  }

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "workspace.settings_update",
    resource: `workspace:${ctx.workspace.id}`,
    metadata: {},
  });
  revalidatePath("/app/settings/general");
  revalidatePath("/app", "layout");
  return { ok: true };
}
