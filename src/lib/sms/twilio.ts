import "server-only";
import { env, isTwilioConfigured } from "@/lib/env";

interface SendSmsInput {
  to: string;
  body: string;
}

interface TwilioMessage {
  sid: string;
  status: string;
}

/**
 * Send an SMS via Twilio. Returns `{ skipped: true }` when Twilio is not
 * configured — callers should surface the honest state.
 */
export async function sendSms(
  input: SendSmsInput
): Promise<{ sid?: string; status?: string; skipped?: boolean; reason?: string }> {
  if (!isTwilioConfigured()) {
    return { skipped: true, reason: "TWILIO_* env not configured" };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    env.twilioAccountSid
  )}/Messages.json`;

  const credentials = Buffer.from(
    `${env.twilioAccountSid}:${env.twilioAuthToken}`
  ).toString("base64");

  const body = new URLSearchParams({
    To: input.to,
    From: env.twilioFromNumber,
    Body: input.body,
  });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Twilio error (${res.status}): ${detail.slice(0, 240)}`);
  }
  const message = (await res.json()) as TwilioMessage;
  return { sid: message.sid, status: message.status };
}
