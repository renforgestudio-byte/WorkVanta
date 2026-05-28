"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { recordAudit } from "@/lib/auth/audit";

export type CommentResult =
  | { ok: true; id?: string }
  | { ok?: false; error?: string };

const AddCommentSchema = z.object({
  entity_type: z.string().min(1).max(60),
  entity_id: z.string().uuid(),
  body: z.string().min(1, "Comment can't be empty").max(8000),
  parent_comment_id: z.string().uuid().optional().nullable(),
  /** Profile IDs the composer flagged as @mentioned. */
  mentioned_profile_ids: z.array(z.string().uuid()).max(20).default([]),
  /** Path to revalidate after the write (the detail page). */
  revalidate_path: z.string().max(300).optional(),
});

/**
 * Add a comment to any entity. Parses the explicit `mentioned_profile_ids`
 * the composer sends (we don't regex names server-side), writes a `mentions`
 * row + a `notifications` row for each mentioned member, and logs activity.
 */
export async function addComment(input: unknown): Promise<CommentResult> {
  const parsed = AddCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid comment" };
  }
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const data = parsed.data;

  const { data: comment, error } = await supabase
    .from("comments")
    .insert({
      workspace_id: ctx.workspace.id,
      entity_type: data.entity_type,
      entity_id: data.entity_id,
      parent_comment_id: data.parent_comment_id ?? null,
      body: data.body,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  const commentId = (comment as { id: string }).id;

  // Fan out @mentions → mentions + notifications (dedup, skip self).
  const targets = [...new Set(data.mentioned_profile_ids)].filter(
    (pid) => pid !== ctx.user.id
  );
  if (targets.length > 0) {
    const preview =
      data.body.length > 140 ? data.body.slice(0, 140) + "…" : data.body;
    for (const profileId of targets) {
      const { data: notif } = await supabase
        .from("notifications")
        .insert({
          workspace_id: ctx.workspace.id,
          recipient_id: profileId,
          actor_id: ctx.user.id,
          title: `${ctx.user.fullName ?? "Someone"} mentioned you`,
          body: preview,
          category: "mention",
          priority: "normal",
          link_url: data.revalidate_path ?? null,
        })
        .select("id")
        .single();
      await supabase.from("mentions").insert({
        workspace_id: ctx.workspace.id,
        source_type: "comment",
        source_id: commentId,
        mentioned_profile_id: profileId,
        mentioned_by: ctx.user.id,
        notification_id: notif ? (notif as { id: string }).id : null,
      });
    }
  }

  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "comment.create",
    resource: `${data.entity_type}:${data.entity_id}`,
    metadata: { comment_id: commentId, mentions: targets.length },
  });

  if (data.revalidate_path) revalidatePath(data.revalidate_path);
  return { ok: true, id: commentId };
}

const EditCommentSchema = z.object({
  id: z.string().uuid(),
  body: z.string().min(1).max(8000),
  revalidate_path: z.string().max(300).optional(),
});

export async function editComment(input: unknown): Promise<CommentResult> {
  const parsed = EditCommentSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  // RLS + created_by check: only the author edits. We scope by both.
  const { error } = await supabase
    .from("comments")
    .update({ body: parsed.data.body, edited_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("created_by", ctx.user.id);
  if (error) return { error: error.message };
  if (parsed.data.revalidate_path) revalidatePath(parsed.data.revalidate_path);
  return { ok: true };
}

const DeleteCommentSchema = z.object({
  id: z.string().uuid(),
  revalidate_path: z.string().max(300).optional(),
});

export async function deleteComment(input: unknown): Promise<CommentResult> {
  const parsed = DeleteCommentSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  // Soft delete; author or workspace admin (RLS write policy gates admins too).
  const { error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", parsed.data.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "comment.delete",
    resource: `comment:${parsed.data.id}`,
  });
  if (parsed.data.revalidate_path) revalidatePath(parsed.data.revalidate_path);
  return { ok: true };
}

export async function resolveComment(input: {
  id: string;
  resolved: boolean;
  revalidate_path?: string;
}): Promise<CommentResult> {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("comments")
    .update({
      resolved_at: input.resolved ? new Date().toISOString() : null,
      resolved_by: input.resolved ? ctx.user.id : null,
    })
    .eq("id", input.id);
  if (error) return { error: error.message };
  if (input.revalidate_path) revalidatePath(input.revalidate_path);
  return { ok: true };
}
