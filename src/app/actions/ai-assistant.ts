"use server";

import { z } from "zod";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { hasPermission } from "@/lib/auth/permissions";
import { chatViaWorkspaceProvider, type DispatchMessage } from "@/lib/ai/dispatcher";
import { AI_FEATURE_KEYS } from "@/lib/ai/feature-keys";

export type AssistantResult =
  | {
      ok: true;
      text: string;
      provider: string;
      model: string;
      totalTokens: number;
      costCents: number;
      isByok: boolean;
    }
  | { ok: false; error: string; kind: "limit" | "setup" | "permission" | "provider" };

const InputSchema = z.object({
  // The full visible conversation so the model has context. We cap length to
  // keep token use bounded; the dispatcher also enforces maxTokens on output.
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(8000),
      })
    )
    .min(1)
    .max(40),
});

const SYSTEM_PROMPT = `You are WorkVanta's in-app assistant for a service business operator.
Be concise and practical. You can help summarize records, draft emails/SMS,
outline SOPs, and answer how-to questions about running the workspace. When you
don't have data access, say what the user should open in the app instead of
inventing specifics. Never fabricate customer, financial, or patient data.`;

/**
 * AI assistant chat turn. Routes through the BYOK-aware dispatcher, which
 * enforces the usage limit (consume_ai_usage), decrypts the workspace key
 * server-side, calls the provider, and records an ai_usage_events row.
 * Returns a typed failure the chat UI maps to a friendly state.
 */
export async function sendAssistantMessage(input: unknown): Promise<AssistantResult> {
  const parsed = InputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid message.", kind: "setup" };
  }
  const ctx = await requireWorkspaceContext();

  // Members without records.create can still read; gate AI write actions to
  // roles that can act. Viewers get a permission message.
  if (!hasPermission(ctx.role, "records.create")) {
    return {
      ok: false,
      error: "Your role can view the workspace but not use the AI assistant.",
      kind: "permission",
    };
  }

  const messages: DispatchMessage[] = parsed.data.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const result = await chatViaWorkspaceProvider({
    workspaceId: ctx.workspace.id,
    userId: ctx.user.id,
    featureKey: AI_FEATURE_KEYS.assistant_chat,
    system: SYSTEM_PROMPT,
    messages,
    maxTokens: 1024,
  });

  if (result.ok) {
    return {
      ok: true,
      text: result.text,
      provider: result.provider,
      model: result.model,
      totalTokens: result.totalTokens,
      costCents: result.costCents,
      isByok: result.isByok,
    };
  }

  switch (result.error) {
    case "limit_reached":
      return {
        ok: false,
        kind: "limit",
        error:
          "You've reached your AI usage limit for this billing cycle. Upgrade your AI add-on or wait until it resets.",
      };
    case "no_provider":
    case "config_error":
      return { ok: false, kind: "setup", error: result.message };
    case "phi_not_allowed":
      return { ok: false, kind: "setup", error: result.message };
    case "provider_error":
      return {
        ok: false,
        kind: "provider",
        error: `${result.provider}: ${result.message}`,
      };
    default:
      return { ok: false, kind: "provider", error: "AI request failed." };
  }
}
