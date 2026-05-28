import "server-only";

import { createServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptApiKey } from "@/lib/ai/encryption";
import { PHI_FEATURE_KEYS, type AiFeatureKey } from "@/lib/ai/feature-keys";
import { env, isAiByokConfigured } from "@/lib/env";

/**
 * BYOK-aware AI dispatcher.
 *
 * Every AI feature call MUST go through this function. It:
 *   1. Calls public.consume_ai_usage() to check + decrement the workspace's
 *      action counter. Bails with `limit_reached` if `allowed=false`.
 *   2. Loads the workspace's default provider (or the platform default).
 *   3. Decrypts the API key server-side (never in the browser).
 *   4. Routes to the right provider HTTP API.
 *   5. Inserts an `ai_usage_events` row with actual tokens + cost.
 *   6. Returns the text + usage info to the caller.
 *
 * Callers should never instantiate provider SDKs directly.
 */

export interface DispatchMessage {
  role: "user" | "assistant";
  content: string;
}

export interface DispatchOptions {
  workspaceId: string;
  userId: string;
  featureKey: AiFeatureKey;
  system?: string;
  messages: DispatchMessage[];
  maxTokens?: number;
  temperature?: number;
  /** Override the workspace default model. */
  modelOverride?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  /** Set to true if the call is billable against a paid add-on. */
  isBillable?: boolean;
  /** Add-on slug, when billable. */
  aiAddonSlug?: string;
}

export type DispatchSuccess = {
  ok: true;
  text: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costCents: number;
  isByok: boolean;
  usageEventId: string | null;
};

export type DispatchFailure =
  | { ok: false; error: "limit_reached"; scope: string; resetAt: string | null }
  | { ok: false; error: "no_provider"; message: string }
  | { ok: false; error: "phi_not_allowed"; message: string }
  | { ok: false; error: "provider_error"; provider: string; message: string }
  | { ok: false; error: "config_error"; message: string };

export type DispatchResult = DispatchSuccess | DispatchFailure;

interface ProviderRow {
  id: string;
  provider_slug: string;
  api_key_encrypted: string | null;
  endpoint_url: string | null;
  default_model_slug: string | null;
  is_default: boolean;
  enabled: boolean;
  status: string;
}

interface ModelRow {
  slug: string;
  provider_slug: string;
  input_price_per_1m_cents: number | null;
  output_price_per_1m_cents: number | null;
  is_default: boolean;
}

export async function chatViaWorkspaceProvider(
  opts: DispatchOptions
): Promise<DispatchResult> {
  // 0. Healthcare PHI gate — feature requires explicit workspace allow flag.
  //    We treat PHI features as not allowed by default; the future
  //    healthcare module will set a `phi_ai_allowed` workspace flag and gate
  //    this check on it. For now PHI features are blocked.
  if (PHI_FEATURE_KEYS.has(opts.featureKey)) {
    return {
      ok: false,
      error: "phi_not_allowed",
      message:
        "Healthcare AI features require workspace PHI compliance setup, which has not been enabled.",
    };
  }

  const supabase = await createServerClient();

  // 1. Resolve the provider settings to use.
  //    Order: (a) workspace default that is enabled and connected,
  //           (b) any connected workspace provider,
  //           (c) platform_default if its env key is set.
  const { data: settings } = await supabase
    .from("workspace_ai_provider_settings")
    .select(
      "id,provider_slug,api_key_encrypted,endpoint_url,default_model_slug,is_default,enabled,status"
    )
    .eq("workspace_id", opts.workspaceId)
    .eq("enabled", true);

  const candidates = (settings ?? []) as ProviderRow[];
  let chosen: ProviderRow | null = null;

  // Prefer workspace default first.
  chosen =
    candidates.find((s) => s.is_default && s.status === "connected") ?? null;
  if (!chosen) chosen = candidates.find((s) => s.status === "connected") ?? null;

  let providerSlug = chosen?.provider_slug ?? "platform_default";
  let isByok = Boolean(chosen) && providerSlug !== "platform_default";

  // For platform_default we need the env Anthropic key.
  if (!chosen && !env.anthropicApiKey) {
    return {
      ok: false,
      error: "no_provider",
      message:
        "No AI provider configured for this workspace and the platform default is not available.",
    };
  }

  // BYOK rows must have a key on file AND BYOK env must be set.
  if (chosen && chosen.api_key_encrypted) {
    if (!isAiByokConfigured()) {
      return {
        ok: false,
        error: "config_error",
        message:
          "BYOK envelope key (WORKSPACE_AI_KEY_ENC) is missing. Cannot decrypt the workspace's API key.",
      };
    }
  } else if (chosen && providerSlug !== "platform_default") {
    return {
      ok: false,
      error: "no_provider",
      message: `${providerSlug} is selected but has no API key on file.`,
    };
  }

  // 2. Resolve the model.
  let modelSlug =
    opts.modelOverride ??
    chosen?.default_model_slug ??
    (await defaultModelFor(providerSlug)) ??
    "";

  if (!modelSlug && providerSlug === "platform_default") {
    modelSlug = "claude-sonnet-4-6";
  }

  // 3. Check usage limit BEFORE calling the provider (1 action upfront).
  //    The Postgres helper handles automatic period reset + tightest-scope
  //    selection (addon > feature > provider > workspace).
  const { data: limitCheck, error: limitError } = await supabase.rpc(
    "consume_ai_usage",
    {
      p_workspace_id: opts.workspaceId,
      p_provider_slug: providerSlug,
      p_feature_key: opts.featureKey,
      p_addon_slug: opts.aiAddonSlug ?? null,
      p_actions: 1,
      p_tokens: 0,
      p_cost_cents: 0,
    }
  );

  if (limitError) {
    return {
      ok: false,
      error: "config_error",
      message: `Usage check failed: ${limitError.message}`,
    };
  }

  const limit = Array.isArray(limitCheck) ? limitCheck[0] : limitCheck;
  if (limit && limit.allowed === false) {
    return {
      ok: false,
      error: "limit_reached",
      scope: limit.scope ?? "workspace",
      resetAt: null,
    };
  }

  // 4. Decrypt API key (only for BYOK).
  let apiKey = "";
  if (chosen && chosen.api_key_encrypted) {
    try {
      apiKey = decryptApiKey(chosen.api_key_encrypted);
    } catch (e) {
      return {
        ok: false,
        error: "config_error",
        message:
          e instanceof Error
            ? `Could not decrypt API key: ${e.message}`
            : "Could not decrypt API key.",
      };
    }
  } else {
    apiKey = env.anthropicApiKey;
  }

  // 5. Call the provider.
  let response: { text: string; inputTokens: number; outputTokens: number };
  try {
    response = await callProvider({
      provider: providerSlug,
      apiKey,
      endpoint: chosen?.endpoint_url ?? null,
      model: modelSlug,
      system: opts.system,
      messages: opts.messages,
      maxTokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature,
    });
  } catch (e) {
    // Record the failure as a usage event with succeeded=false so analytics show it.
    const { data: failedEvent } = await supabase
      .from("ai_usage_events")
      .insert({
        workspace_id: opts.workspaceId,
        user_id: opts.userId,
        provider_slug: providerSlug,
        model_slug: modelSlug || null,
        feature_key: opts.featureKey,
        succeeded: false,
        error_message: e instanceof Error ? e.message : String(e),
        is_byok: isByok,
        is_billable: opts.isBillable ?? false,
        related_entity_type: opts.relatedEntityType ?? null,
        related_entity_id: opts.relatedEntityId ?? null,
      })
      .select("id")
      .single();

    return {
      ok: false,
      error: "provider_error",
      provider: providerSlug,
      message: e instanceof Error ? e.message : String(e),
      // failedEvent intentionally not surfaced — caller already knows the failure.
      ...(failedEvent ? {} : {}),
    };
  }

  // 6. Compute cost from the model catalog.
  const cost = await computeCost(
    providerSlug,
    modelSlug,
    response.inputTokens,
    response.outputTokens
  );

  // 7. Record the successful usage event.
  const { data: event } = await supabase
    .from("ai_usage_events")
    .insert({
      workspace_id: opts.workspaceId,
      user_id: opts.userId,
      provider_slug: providerSlug,
      model_slug: modelSlug || null,
      feature_key: opts.featureKey,
      input_tokens: response.inputTokens,
      output_tokens: response.outputTokens,
      total_tokens: response.inputTokens + response.outputTokens,
      estimated_cost_cents: cost,
      succeeded: true,
      is_byok: isByok,
      is_billable: opts.isBillable ?? false,
      related_entity_type: opts.relatedEntityType ?? null,
      related_entity_id: opts.relatedEntityId ?? null,
    })
    .select("id")
    .single();

  // 8. Bump last_used_at on the provider settings (best effort).
  if (chosen) {
    await supabase
      .from("workspace_ai_provider_settings")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", chosen.id);
  }

  // 9. Add the actual token/cost increments to ai_usage_limits running
  //    totals. Done via the service-role admin client because the function
  //    we'd otherwise use (consume_ai_usage) also re-checks the action
  //    limit and we've already passed that gate.
  try {
    const admin = createAdminClient();
    await admin
      .from("ai_usage_limits")
      .update({
        current_tokens:
          (limit && typeof limit.current_tokens === "number"
            ? limit.current_tokens
            : 0) +
          response.inputTokens +
          response.outputTokens,
        current_cost_cents:
          (limit && typeof limit.current_cost_cents === "number"
            ? limit.current_cost_cents
            : 0) + cost,
      })
      .eq("workspace_id", opts.workspaceId)
      .eq("scope", limit?.scope ?? "workspace");
  } catch {
    // Non-fatal — the canonical numbers are still in ai_usage_events.
  }

  return {
    ok: true,
    text: response.text,
    provider: providerSlug,
    model: modelSlug,
    inputTokens: response.inputTokens,
    outputTokens: response.outputTokens,
    totalTokens: response.inputTokens + response.outputTokens,
    costCents: cost,
    isByok,
    usageEventId: (event?.id as string | null) ?? null,
  };
}

// ---------------------------------------------------------------------
// Provider-specific HTTP calls
// ---------------------------------------------------------------------

interface CallArgs {
  provider: string;
  apiKey: string;
  endpoint: string | null;
  model: string;
  system?: string;
  messages: DispatchMessage[];
  maxTokens: number;
  temperature?: number;
}

interface ProviderResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

async function callProvider(args: CallArgs): Promise<ProviderResponse> {
  switch (args.provider) {
    case "platform_default":
    case "anthropic":
      return callAnthropic(args);
    case "openai":
    case "openrouter":
    case "custom_openai_compatible":
    case "ollama_local":
      return callOpenAiCompatible(args);
    case "google_gemini":
      return callGemini(args);
    default:
      throw new Error(`Unsupported AI provider: ${args.provider}`);
  }
}

async function callAnthropic(args: CallArgs): Promise<ProviderResponse> {
  if (!args.apiKey) throw new Error("Anthropic API key is missing.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": args.apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: args.model || "claude-sonnet-4-6",
      max_tokens: args.maxTokens,
      temperature: args.temperature,
      system: args.system,
      messages: args.messages,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Anthropic ${res.status}: ${detail.slice(0, 240)}`);
  }
  const body = (await res.json()) as {
    content: { type: string; text: string }[];
    usage: { input_tokens: number; output_tokens: number };
  };
  const text = body.content
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("\n");
  return {
    text,
    inputTokens: body.usage.input_tokens,
    outputTokens: body.usage.output_tokens,
  };
}

async function callOpenAiCompatible(args: CallArgs): Promise<ProviderResponse> {
  let baseUrl: string;
  if (args.provider === "openai") baseUrl = "https://api.openai.com/v1";
  else if (args.provider === "openrouter") baseUrl = "https://openrouter.ai/api/v1";
  else if (args.provider === "ollama_local")
    baseUrl = (args.endpoint || "http://localhost:11434").replace(/\/$/, "") + "/v1";
  else if (args.provider === "custom_openai_compatible") {
    if (!args.endpoint) throw new Error("Custom provider requires an endpoint URL.");
    baseUrl = args.endpoint.replace(/\/$/, "");
  } else {
    throw new Error(`Unsupported OpenAI-compatible provider: ${args.provider}`);
  }

  const messages: { role: string; content: string }[] = [];
  if (args.system) messages.push({ role: "system", content: args.system });
  for (const m of args.messages) messages.push({ role: m.role, content: m.content });

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${args.apiKey || "ollama"}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: args.model || "gpt-4o-mini",
      messages,
      max_tokens: args.maxTokens,
      temperature: args.temperature,
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`${args.provider} ${res.status}: ${detail.slice(0, 240)}`);
  }
  const body = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = body.choices?.[0]?.message?.content ?? "";
  return {
    text,
    inputTokens: body.usage?.prompt_tokens ?? 0,
    outputTokens: body.usage?.completion_tokens ?? 0,
  };
}

async function callGemini(args: CallArgs): Promise<ProviderResponse> {
  if (!args.apiKey) throw new Error("Gemini API key is missing.");
  const model = args.model || "gemini-1.5-pro";
  const url = `https://generativelanguage.googleapis.com/v1/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(args.apiKey)}`;
  const contents = args.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      maxOutputTokens: args.maxTokens,
      temperature: args.temperature,
    },
  };
  if (args.system) {
    body.systemInstruction = { parts: [{ text: args.system }] };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Gemini ${res.status}: ${detail.slice(0, 240)}`);
  }
  const json = (await res.json()) as {
    candidates: { content: { parts: { text: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") ?? "";
  return {
    text,
    inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

// ---------------------------------------------------------------------
// Catalog lookups
// ---------------------------------------------------------------------

async function defaultModelFor(providerSlug: string): Promise<string | null> {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("ai_model_catalog")
    .select("slug")
    .eq("provider_slug", providerSlug)
    .eq("status", "active")
    .eq("is_default", true)
    .maybeSingle();
  return (data?.slug as string | undefined) ?? null;
}

async function computeCost(
  providerSlug: string,
  modelSlug: string,
  inputTokens: number,
  outputTokens: number
): Promise<number> {
  if (!modelSlug) return 0;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("ai_model_catalog")
    .select("input_price_per_1m_cents,output_price_per_1m_cents")
    .eq("provider_slug", providerSlug)
    .eq("slug", modelSlug)
    .maybeSingle();
  const row = data as Pick<
    ModelRow,
    "input_price_per_1m_cents" | "output_price_per_1m_cents"
  > | null;
  if (!row) return 0;
  const inputCost = ((row.input_price_per_1m_cents ?? 0) * inputTokens) / 1_000_000;
  const outputCost = ((row.output_price_per_1m_cents ?? 0) * outputTokens) / 1_000_000;
  return Math.round(inputCost + outputCost);
}
