/**
 * Notification categories and channels shared by the Notification Preferences
 * page and the updateUserPreferences action. The per-category channel matrix is
 * persisted to user_preferences.notification_channels (JSONB).
 */

export const NOTIFICATION_CHANNELS = ["email", "inapp", "sms"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export interface NotificationCategory {
  key: string;
  label: string;
  description: string;
  /** Default channel state when the user hasn't customized this category. */
  defaults: Record<NotificationChannel, boolean>;
}

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  {
    key: "mentions",
    label: "Mentions & Messages",
    description: "When you're mentioned or messaged by teammates.",
    defaults: { email: true, inapp: true, sms: false },
  },
  {
    key: "tasks",
    label: "Task Updates",
    description: "Changes to tasks you're assigned to, created, or following.",
    defaults: { email: true, inapp: true, sms: false },
  },
  {
    key: "crm",
    label: "CRM Updates",
    description: "New leads, contact updates, and pipeline changes.",
    defaults: { email: true, inapp: true, sms: false },
  },
  {
    key: "approvals",
    label: "Approvals",
    description: "Requests for approval and status changes.",
    defaults: { email: true, inapp: true, sms: false },
  },
  {
    key: "billing",
    label: "Billing Alerts",
    description: "Invoices, payments, and billing reminders.",
    defaults: { email: true, inapp: false, sms: false },
  },
  {
    key: "security",
    label: "Security Alerts",
    description: "Login activity, password changes, and security updates.",
    defaults: { email: true, inapp: true, sms: true },
  },
];

/** Form field name for a category/channel checkbox, e.g. "nc_mentions_email". */
export function channelFieldName(
  categoryKey: string,
  channel: NotificationChannel
): string {
  return `nc_${categoryKey}_${channel}`;
}

/**
 * Resolves the effective channel state for a category: the saved value when
 * present, otherwise the category's real defaults.
 */
export function resolveChannels(
  category: NotificationCategory,
  saved: Record<string, { email?: boolean; inapp?: boolean; sms?: boolean }>
): Record<NotificationChannel, boolean> {
  const stored = saved[category.key];
  if (!stored) return category.defaults;
  return {
    email: stored.email ?? category.defaults.email,
    inapp: stored.inapp ?? category.defaults.inapp,
    sms: stored.sms ?? category.defaults.sms,
  };
}
