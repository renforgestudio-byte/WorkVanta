"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

const SendSchema = z.object({
  thread_id: z.string().uuid(),
  body: z.string().min(1, "Message can't be empty").max(8000),
  /** internal note vs outbound message */
  as_note: z.boolean().default(false),
});

/**
 * Send a message in a thread.
 *
 * Honesty rule: we only mark a message `sent` for the `internal` channel,
 * which is fully owned by WorkVanta. For external channels (email/Meta/
 * WhatsApp) without a connected, valid provider, the message is saved as
 * `queued` with a clear status — we never fake `delivered` on a channel we
 * can't actually deliver through. Real provider delivery + status callbacks
 * land per-channel as each integration's send path is wired.
 */
export async function sendMessage(input: unknown): Promise<Result> {
  const parsed = SendSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid message" };
  }
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();

  const { data: thread } = await supabase
    .from("message_threads")
    .select("id,channel_type")
    .eq("id", parsed.data.thread_id)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!thread) return { error: "Thread not found" };
  const channelType = (thread as { channel_type: string }).channel_type;

  const isInternal = channelType === "internal" || parsed.data.as_note;
  // For external channels we can't deliver without a connected provider, so
  // the message is queued (honest) rather than marked sent.
  const status = isInternal ? "sent" : "queued";

  const { data: msg, error } = await supabase
    .from("messages")
    .insert({
      workspace_id: ctx.workspace.id,
      thread_id: parsed.data.thread_id,
      sender_profile_id: ctx.user.id,
      sender_name: ctx.user.fullName ?? ctx.user.email,
      direction: parsed.data.as_note ? "internal" : "outbound",
      message_type: parsed.data.as_note ? "note" : "message",
      body_text: parsed.data.body,
      status,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  // Bump the thread's last-message preview.
  await supabase
    .from("message_threads")
    .update({
      last_message_at: new Date().toISOString(),
      last_message_preview:
        parsed.data.body.length > 140
          ? parsed.data.body.slice(0, 140) + "…"
          : parsed.data.body,
    })
    .eq("id", parsed.data.thread_id);

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: parsed.data.as_note ? "message.note" : "message.send",
    resource: `thread:${parsed.data.thread_id}`,
    metadata: { channel: channelType, status },
  });

  revalidatePath(`/app/messages/${parsed.data.thread_id}`);
  revalidatePath("/app/inbox");
  return { ok: true, id: (msg as { id: string }).id };
}

const CreateThreadSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(200),
  channel_type: z.string().default("internal"),
  first_message: z.string().max(8000).optional().nullable(),
});

export async function createThread(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  const parsed = CreateThreadSchema.safeParse({
    subject: formData.get("subject"),
    channel_type: formData.get("channel_type") || "internal",
    first_message: strOrNull(formData.get("first_message")),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid thread" };
  }
  const supabase = await createServerClient();
  const { data: thread, error } = await supabase
    .from("message_threads")
    .insert({
      workspace_id: ctx.workspace.id,
      channel_type: parsed.data.channel_type,
      subject: parsed.data.subject,
      status: "open",
      created_by: ctx.user.id,
      last_message_at: new Date().toISOString(),
      last_message_preview: parsed.data.first_message ?? null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  const threadId = (thread as { id: string }).id;

  if (parsed.data.first_message) {
    await supabase.from("messages").insert({
      workspace_id: ctx.workspace.id,
      thread_id: threadId,
      sender_profile_id: ctx.user.id,
      sender_name: ctx.user.fullName ?? ctx.user.email,
      direction: parsed.data.channel_type === "internal" ? "internal" : "outbound",
      body_text: parsed.data.first_message,
      status: parsed.data.channel_type === "internal" ? "sent" : "queued",
    });
  }

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "thread.create",
    resource: `thread:${threadId}`,
    metadata: { channel: parsed.data.channel_type },
  });
  revalidatePath("/app/inbox");
  revalidatePath("/app/messages");
  revalidatePath("/app/messages/inbox");
  return { ok: true, id: threadId };
}
