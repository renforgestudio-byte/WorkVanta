import "server-only";
import { createServerClient } from "@/lib/supabase/server";

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  email_notifications: boolean;
  inapp_notifications: boolean;
  sms_notifications: boolean;
  notification_channels: Record<
    string,
    { email?: boolean; inapp?: boolean; sms?: boolean }
  >;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  notification_digest: "instant" | "daily" | "weekly";
  default_view: "list" | "board";
  default_dashboard: string;
  items_per_page: number;
  date_format: string;
  reduced_motion: boolean;
  high_contrast: boolean;
  keyboard_shortcuts: boolean;
  show_online_status: boolean;
  activity_visibility: boolean;
  marketing_emails: boolean;
}

/** Legitimate initial state for a user who hasn't customized anything. */
export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "system",
  email_notifications: true,
  inapp_notifications: true,
  sms_notifications: false,
  notification_channels: {},
  quiet_hours_enabled: false,
  quiet_hours_start: null,
  quiet_hours_end: null,
  notification_digest: "instant",
  default_view: "list",
  default_dashboard: "dashboard",
  items_per_page: 25,
  date_format: "MM/DD/YYYY",
  reduced_motion: false,
  high_contrast: false,
  keyboard_shortcuts: true,
  show_online_status: true,
  activity_visibility: true,
  marketing_emails: false,
};

/**
 * Returns the user's saved preferences merged over defaults.
 * Resilient: if the row (or the table, pre-migration) doesn't exist,
 * returns the real default state rather than throwing.
 */
export async function getUserPreferences(
  userId: string
): Promise<UserPreferences> {
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(data as Partial<UserPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}
