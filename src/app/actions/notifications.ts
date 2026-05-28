"use server";

import { revalidatePath } from "next/cache";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

type Result = { error?: string; ok?: true };

/**
 * Mark all of the current user's unread/unarchived notifications as read.
 * Scoped by RLS (`recipient_id = auth.uid()`), so no extra workspace check
 * is needed. Returns void so it can be used directly as a `<form action>`.
 */
export async function markAllNotificationsRead(
  _formData?: FormData
): Promise<void> {
  if (!supabaseConfigured()) return;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null)
    .is("archived_at", null);

  revalidatePath("/app", "layout");
}

export async function markNotificationRead(id: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function archiveNotification(id: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/app", "layout");
  return { ok: true };
}
