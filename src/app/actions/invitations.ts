"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/resend";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import {
  requireWorkspaceContext,
  setActiveWorkspaceCookie,
} from "@/lib/workspace-context";

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "manager", "member", "viewer"]).default("member"),
});

const INVITE_TTL_DAYS = 14;

type Result = { error?: string; ok?: true; token?: string; emailed?: boolean };

export async function sendInviteAction(formData: FormData): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase is not configured." };
  const ctx = await requireWorkspaceContext();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can invite members." };
  }

  const parsed = inviteSchema.safeParse({
    email: (formData.get("email") as string)?.trim().toLowerCase(),
    role: (formData.get("role") as string) ?? "member",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createServerClient();
  const token = crypto.randomBytes(24).toString("base64url");
  const expires_at = new Date(
    Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const { error } = await supabase.from("workspace_invitations").insert({
    workspace_id: ctx.workspace.id,
    email: parsed.data.email,
    role: parsed.data.role,
    invited_by: ctx.user.id,
    token,
    expires_at,
  });
  if (error) return { error: error.message };

  const acceptUrl = `${env.appUrl}/invite/${token}`;
  let emailed = false;
  try {
    const sent = await sendEmail({
      to: parsed.data.email,
      subject: `You're invited to ${ctx.workspace.name} on WorkVanta`,
      html: inviteEmailHtml({
        workspaceName: ctx.workspace.name,
        inviterName: ctx.user.fullName ?? ctx.user.email,
        acceptUrl,
        role: parsed.data.role,
      }),
      text: `You've been invited to join ${ctx.workspace.name} on WorkVanta as a ${parsed.data.role}.\n\nAccept here: ${acceptUrl}\n\nThis link expires in ${INVITE_TTL_DAYS} days.`,
      replyTo: ctx.user.email,
    });
    emailed = !sent.skipped;
  } catch (err) {
    console.error("[invite email]", err);
    // We still return success — the invite row exists and the link can be
    // shared manually.
  }

  revalidatePath("/app/settings");
  return { ok: true, token, emailed };
}

export async function acceptInviteAction(token: string): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase is not configured." };
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const { data: invite } = await supabase
    .from("workspace_invitations")
    .select("id,workspace_id,email,role,expires_at,accepted_at")
    .eq("token", token)
    .maybeSingle();

  if (!invite) return { error: "Invitation not found." };
  if (invite.accepted_at)
    return { error: "This invitation has already been used." };
  if (new Date(invite.expires_at as string) < new Date()) {
    return { error: "This invitation has expired." };
  }

  const emailMatches =
    (user.email ?? "").toLowerCase() ===
    (invite.email as string).toLowerCase();
  if (!emailMatches) {
    return {
      error: `This invitation was sent to ${invite.email}. Sign in with that email to accept.`,
    };
  }

  const { error: memberErr } = await supabase.from("workspace_members").insert({
    workspace_id: invite.workspace_id,
    user_id: user.id,
    role: invite.role,
    invited_by: null,
  });

  // Treat unique-violation (already a member) as success
  if (memberErr && !/duplicate key/i.test(memberErr.message)) {
    return { error: memberErr.message };
  }

  await supabase
    .from("workspace_invitations")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  // Make the just-joined workspace the active one so the dashboard opens to it.
  await setActiveWorkspaceCookie(invite.workspace_id as string);

  redirect("/app");
}

/**
 * Named alias for the canonical helper requested by the auth flow spec.
 * Delegates to acceptInviteAction (a server action exported above).
 */
export async function acceptWorkspaceInvite(token: string): Promise<Result> {
  return acceptInviteAction(token);
}

function inviteEmailHtml({
  workspaceName,
  inviterName,
  acceptUrl,
  role,
}: {
  workspaceName: string;
  inviterName: string;
  acceptUrl: string;
  role: string;
}) {
  return `<!doctype html>
<html><body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; background:#F8FAFC; padding:24px;">
  <table cellpadding="0" cellspacing="0" style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:32px; border:1px solid #E2E8F0;">
    <tr><td>
      <h1 style="margin:0 0 12px; font-size:22px; color:#071A33;">You're invited to ${escape(workspaceName)}</h1>
      <p style="margin:0 0 16px; color:#0F172A;">${escape(inviterName)} invited you to join <strong>${escape(workspaceName)}</strong> on WorkVanta as a <strong>${escape(role)}</strong>.</p>
      <p style="margin:0 0 24px;">
        <a href="${acceptUrl}" style="display:inline-block; background:linear-gradient(90deg,#2563EB,#5B2BFF); color:#fff; padding:12px 18px; border-radius:10px; text-decoration:none; font-weight:600;">Accept invitation</a>
      </p>
      <p style="margin:0; color:#64748B; font-size:12px;">Or copy this link: ${escape(acceptUrl)}</p>
    </td></tr>
  </table>
</body></html>`;
}

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
