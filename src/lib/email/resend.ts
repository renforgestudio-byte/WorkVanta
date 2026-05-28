import "server-only";
import { env, isResendConfigured } from "@/lib/env";

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

interface ResendResponse {
  id: string;
}

/**
 * Send an email via Resend. Throws if Resend is not configured.
 * Honest semantics: returns `{ skipped: true }` instead of pretending to send.
 */
export async function sendEmail(
  input: SendEmailInput
): Promise<{ id?: string; skipped?: boolean; reason?: string }> {
  if (!isResendConfigured()) {
    return { skipped: true, reason: "RESEND_API_KEY not configured" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.resendFromEmail,
      to: Array.isArray(input.to) ? input.to : [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      reply_to: input.replyTo,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Resend error (${res.status}): ${detail.slice(0, 240)}`);
  }
  const body = (await res.json()) as ResendResponse;
  return { id: body.id };
}
