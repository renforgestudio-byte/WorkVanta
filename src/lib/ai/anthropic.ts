import "server-only";
import { env, isAIProviderConfigured } from "@/lib/env";

interface AnthropicMessage {
  role: "user" | "assistant";
  content:
    | string
    | (
        | { type: "text"; text: string }
        | {
            type: "image";
            source: {
              type: "base64" | "url";
              media_type?: string;
              data?: string;
              url?: string;
            };
          }
      )[];
}

interface AnthropicResponse {
  id: string;
  model: string;
  content: { type: "text"; text: string }[];
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
  };
}

const PRICING_PER_MTOK: Record<string, { input: number; output: number }> = {
  // USD per million tokens, sourced from Anthropic pricing page.
  // Update as Anthropic changes prices.
  "claude-opus-4-5": { input: 15, output: 75 },
  "claude-sonnet-4-5": { input: 3, output: 15 },
  "claude-haiku-4-5": { input: 1, output: 5 },
};

const DEFAULT_MODEL = "claude-sonnet-4-5";

export interface ChatOptions {
  system?: string;
  messages: AnthropicMessage[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ChatResult {
  text: string;
  model: string;
  usage: AnthropicResponse["usage"];
  costUsd: number;
}

export async function chat(opts: ChatOptions): Promise<ChatResult> {
  if (!isAIProviderConfigured() || !env.anthropicApiKey) {
    throw new Error("Anthropic is not configured (ANTHROPIC_API_KEY missing).");
  }
  const model = opts.model ?? DEFAULT_MODEL;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.anthropicApiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature,
      system: opts.system,
      messages: opts.messages,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(
      `Anthropic API error (${res.status}): ${detail.slice(0, 240)}`
    );
  }
  const body = (await res.json()) as AnthropicResponse;
  const text = body.content
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("\n");
  const pricing = PRICING_PER_MTOK[model] ?? PRICING_PER_MTOK[DEFAULT_MODEL];
  const costUsd =
    (body.usage.input_tokens / 1_000_000) * pricing.input +
    (body.usage.output_tokens / 1_000_000) * pricing.output;
  return { text, model, usage: body.usage, costUsd };
}
