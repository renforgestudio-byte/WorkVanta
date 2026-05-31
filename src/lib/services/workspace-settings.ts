import "server-only";
import { createServerClient } from "@/lib/supabase/server";

export interface WorkspaceSettings {
  description: string | null;
  // Business hours
  work_week: string;
  workday_start: string;
  workday_end: string;
  time_format: "12h" | "24h";
  week_starts_on: "sunday" | "monday";
  // Regional
  timezone: string;
  currency: string;
  locale: string;
  date_format: string;
  // System preferences
  allow_task_assignments: boolean;
  require_task_due_dates: boolean;
  enable_time_tracking: boolean;
  enable_email_notifications: boolean;
  enable_timesheets: boolean;
  allow_project_templates: boolean;
  auto_archive_completed: boolean;
  restrict_client_visibility: boolean;
}

/** Legitimate default configuration for a workspace with no saved settings. */
export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  description: null,
  work_week: "mon_fri",
  workday_start: "09:00",
  workday_end: "17:00",
  time_format: "12h",
  week_starts_on: "sunday",
  timezone: "UTC",
  currency: "USD",
  locale: "en-US",
  date_format: "MM/DD/YYYY",
  allow_task_assignments: true,
  require_task_due_dates: false,
  enable_time_tracking: true,
  enable_email_notifications: true,
  enable_timesheets: true,
  allow_project_templates: true,
  auto_archive_completed: false,
  restrict_client_visibility: false,
};

/**
 * Returns saved workspace settings merged over defaults.
 * Resilient: if the row (or the table, pre-migration) is missing, returns the
 * real default configuration rather than throwing.
 */
export async function getWorkspaceSettings(
  workspaceId: string
): Promise<WorkspaceSettings> {
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("workspace_settings")
      .select("*")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (error || !data) return DEFAULT_WORKSPACE_SETTINGS;
    return { ...DEFAULT_WORKSPACE_SETTINGS, ...(data as Partial<WorkspaceSettings>) };
  } catch {
    return DEFAULT_WORKSPACE_SETTINGS;
  }
}
