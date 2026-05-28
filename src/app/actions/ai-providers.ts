"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import {
  encryptApiKey,
  decryptApiKey,
  maskApiKey,
} from "@/lib/ai/encryption";
import { isAiByokConfigured } from "@/lib/env";

export interface AiProviderCatalogRow {
  slug: string;
  name: string;
  description: string | null;
  category: string;
  supports_byok: boolean;
  requires_endpoint: boolean;
  default_endpoint: string | null;
  is_platform_default: boolean;
  status: string;
  sort_order: number;
}

export interface AiModelCatalogRow {
  provider_slug: string;
  slug: string;
  name: string;
  display_name: string | null;
  context_window: number | null;
  max_output_tokens: number | null;
  input_price_per_1m_cents: number | null;
  output_price_per_1m_cents: number | null;
  supports_vision: boolean;
  supports_tools: boolean;
  modality: string;
  is_default: boolean;
  status: string;
}

export interface WorkspaceAiProviderSettingsRow {
  id: string;
  provider_slug: string;
  display_name: string | null;
  api_key_last4: string | null;
  endpoint_url: string | null;
  default_model_slug: string | null;
  enabled: boolean;
  is_default: boolean;
  status: string;
  last_error: string | null;
  last_tested_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

type Result<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | { error: string };

const upsertSchema = z.object({
  provider_slug: z.string().min(1).max(64),
  display_name: z.string().trim().max(80).optional(),
  // Raw API key from the user. Blank means "leave existing key unchanged".
  api_key: z.string().trim().max(500).optional(),
  endpoint_url: z.string().trim().url().max(500).optional().or(z.literal("")),
  default_model_slug: z.string().trim().max(120).optional(),
  enabled: z.boolean().optional(),
  is_default: z.boolean().optional(),
});

const deleteSchema = z.object({ id: z.string().uuid() });

const testSchema = z.object({
  provider_settings_id: z.string().uuid(),
});

/** List the system-wide provider catalog. Public read (RLS allows true). */
export async function listAiProviders(): Promise<AiProviderCatalogRow[]> {
  if (!supabaseConfigured()) return [];
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("ai_provider_catalog")
    .select(
      "slug,name,description,category,supports_byok,requires_endpoint,default_endpoint,is_platform_default,status,sort_order"
    )
    .eq("status", "active")
    .order("sort_order", { ascending: true });
  return (data as AiProviderCatalogRow[] | null) ?? [];
}

/** List models for a given provider. */
export async function listAiModels(
  providerSlug?: string
): Promise<AiModelCatalogRow[]> {
  if (!supabaseConfigured()) return [];
  const supabase = await createServerClient();
  let q = supabase
    .from("ai_model_catalog")
    .select(
      "provider_slug,slug,name,display_name,context_window,max_output_tokens,input_price_per_1m_cents,output_price_per_1m_cents,supports_vision,supports_tools,modality,is_default,status"
    )
    .eq("status", "active")
    .order("provider_slug", { ascending: true })
    .order("is_default", { ascending: false })
    .order("name", { ascending: true });
  if (providerSlug) q = q.eq("provider_slug", providerSlug);
  const { data } = await q;
  return (data as AiModelCatalogRow[] | null) ?? [];
}

/** List the calling workspace's provider settings. */
export async function listWorkspaceAiSettings(): Promise<
  WorkspaceAiProviderSettingsRow[]
> {
  if (!supabaseConfigured()) return [];
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("workspace_ai_provider_settings")
    .select(
      "id,provider_slug,display_name,api_key_last4,endpoint_url,default_model_slug,enabled,is_default,status,last_error,last_tested_at,last_used_at,created_at"
    )
    .eq("workspace_id", ctx.workspace.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });
  return (data as WorkspaceAiProviderSettingsRow[] | null) ?? [];
}

/** Create or update a provider configuration for the active workspace. */
export async function upsertAiProviderSettings(
  input: z.input<typeof upsertSchema>
): Promise<Result<{ id: string }>> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  if (!isAiByokConfigured()) {
    return {
      error:
        "BYOK is not enabled on this deployment. Ask an administrator to set WORKSPACE_AI_KEY_ENC.",
    };
  }
  const ctx = await requireWorkspaceContext();
  const parsed = upsertSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid provider settings." };

  const supabase = await createServerClient();

  // Verify provider exists and supports BYOK (or is the platform default).
  const { data: provider } = await supabase
    .from("ai_provider_catalog")
    .select("slug,supports_byok,requires_endpoint,is_platform_default")
    .eq("slug", parsed.data.provider_slug)
    .maybeSingle();
  if (!provider) return { error: "Unknown AI provider." };

  // Platform default provider doesn't accept a key; only enabled flag.
  if (provider.is_platform_default && parsed.data.api_key) {
    return {
      error: "The platform default provider does not accept an API key.",
    };
  }

  if (
    provider.requires_endpoint &&
    !(parsed.data.endpoint_url || "").trim() &&
    parsed.data.api_key !== undefined
  ) {
    return {
      error: `${parsed.data.provider_slug} requires an endpoint URL.`,
    };
  }

  // Encrypt the API key on the server (if provided).
  let api_key_encrypted: string | undefined;
  let api_key_last4: string | undefined;
  if (parsed.data.api_key) {
    try {
      api_key_encrypted = encryptApiKey(parsed.data.api_key);
      api_key_last4 = maskApiKey(parsed.data.api_key);
    } catch (e) {
      return {
        error:
          e instanceof Error
            ? e.message
            : "Could not encrypt the API key.",
      };
    }
  }

  // Find existing row, if any.
  const { data: existing } = await supabase
    .from("workspace_ai_provider_settings")
    .select("id")
    .eq("workspace_id", ctx.workspace.id)
    .eq("provider_slug", parsed.data.provider_slug)
    .maybeSingle();

  // If this row will be the default, unset other defaults in this workspace.
  if (parsed.data.is_default) {
    await supabase
      .from("workspace_ai_provider_settings")
      .update({ is_default: false })
      .eq("workspace_id", ctx.workspace.id);
  }

  const patch: Record<string, unknown> = {
    workspace_id: ctx.workspace.id,
    provider_slug: parsed.data.provider_slug,
    display_name: parsed.data.display_name ?? null,
    endpoint_url: (parsed.data.endpoint_url || "").trim() || null,
    default_model_slug: parsed.data.default_model_slug ?? null,
    enabled: parsed.data.enabled ?? true,
    is_default: parsed.data.is_default ?? false,
    status: api_key_encrypted || provider.is_platform_default
      ? "needs_setup"
      : existing
        ? "needs_setup"
        : "needs_setup",
  };
  if (api_key_encrypted !== undefined) {
    patch.api_key_encrypted = api_key_encrypted;
    patch.api_key_last4 = api_key_last4;
    patch.status = "needs_setup"; // bumped to 'connected' on successful test
  }
  if (!existing) patch.created_by = ctx.user.id;

  const { data: saved, error } = existing
    ? await supabase
        .from("workspace_ai_provider_settings")
        .update(patch)
        .eq("id", existing.id)
        .select("id")
        .single()
    : await supabase
        .from("workspace_ai_provider_settings")
        .insert(patch)
        .select("id")
        .single();

  if (error || !saved) return { error: error?.message ?? "Save failed." };

  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "ai_provider_settings",
    entity_id: saved.id,
    action: existing ? "updated" : "created",
    metadata: {
      provider: parsed.data.provider_slug,
      key_rotated: Boolean(api_key_encrypted),
    },
  });

  revalidatePath("/app", "layout");
  return { ok: true, data: { id: saved.id as string } };
}

/** Delete (rotate-out) a provider settings row. */
export async function deleteAiProviderSettings(
  input: z.input<typeof deleteSchema>
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid id." };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("workspace_ai_provider_settings")
    .delete()
    .eq("id", parsed.data.id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };

  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "ai_provider_settings",
    entity_id: parsed.data.id,
    action: "deleted",
    metadata: {},
  });

  revalidatePath("/app", "layout");
  return { ok: true };
}

/**
 * Smoke-test the configured provider. Currently calls a tiny "ping" request:
 * - anthropic: 1 token completion
 * - openai: models endpoint
 * - google_gemini: models endpoint
 * - openrouter: models endpoint
 * - ollama_local / custom_openai_compatible: GET endpoint
 * Records the result in ai_provider_connection_tests + updates status.
 */
export async function testAiProviderConnection(
  input: z.input<typeof testSchema>
): Promise<Result<{ status: string; latency_ms: number; model?: string }>> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  if (!isAiByokConfigured()) return { error: "BYOK is not enabled." };
  const ctx = await requireWorkspaceContext();
  const parsed = testSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid id." };

  const supabase = await createServerClient();
  const { data: settings } = await supabase
    .from("workspace_ai_provider_settings")
    .select(
      "id,provider_slug,api_key_encrypted,endpoint_url,default_model_slug"
    )
    .eq("id", parsed.data.provider_settings_id)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!settings) return { error: "Provider settings not found." };
  if (!settings.api_key_encrypted) {
    return { error: "No API key on file for this provider." };
  }

  let apiKey: string;
  try {
    apiKey = decryptApiKey(settings.api_key_encrypted);
  } catch (e) {
    return {
      error:
        e instanceof Error
          ? `Could not decrypt API key: ${e.message}`
          : "Could not decrypt API key.",
    };
  }

  const started = Date.now();
  let ok = false;
  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let modelUsed: string | undefined;

  try {
    const endpoint = settings.endpoint_url || undefined;
    const result = await pingProvider(
      settings.provider_slug,
      apiKey,
      endpoint,
      settings.default_model_slug ?? undefined
    );
    ok = result.ok;
    httpStatus = result.status;
    errorMessage = result.error ?? null;
    modelUsed = result.model;
  } catch (e) {
    ok = false;
    errorMessage = e instanceof Error ? e.message : String(e);
  }

  const latency = Date.now() - started;
  const newStatus = ok ? "connected" : "error";

  // Record test result.
  await supabase.from("ai_provider_connection_tests").insert({
    workspace_id: ctx.workspace.id,
    provider_settings_id: settings.id,
    tested_by: ctx.user.id,
    result: ok ? "success" : "failure",
    status_code: httpStatus,
    error_message: errorMessage,
    latency_ms: latency,
    model_slug: modelUsed ?? null,
  });

  // Update settings status + last_tested_at.
  await supabase
    .from("workspace_ai_provider_settings")
    .update({
      status: newStatus,
      last_error: ok ? null : errorMessage,
      last_tested_at: new Date().toISOString(),
    })
    .eq("id", settings.id);

  if (!ok) return { error: errorMessage ?? "Connection test failed." };
  return {
    ok: true,
    data: { status: newStatus, latency_ms: latency, model: modelUsed },
  };
}

/**
 * Provider-specific ping. Returns ok=true if credentials authenticate.
 * Intentionally lightweight: no completion is generated for cost-sensitive
 * providers; we just verify the key is accepted.
 */
async function pingProvider(
  slug: string,
  apiKey: string,
  endpointOverride: string | undefined,
  defaultModel: string | undefined
): Promise<{ ok: boolean; status: number; error?: string; model?: string }> {
  if (slug === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "openai") {
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: { authorization: `Bearer ${apiKey}` },
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "google_gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1/models?key=${encodeURIComponent(apiKey)}`
    );
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "openrouter") {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { authorization: `Bearer ${apiKey}` },
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "ollama_local") {
    const base = endpointOverride || "http://localhost:11434";
    const res = await fetch(`${base.replace(/\/$/, "")}/api/tags`);
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "custom_openai_compatible") {
    if (!endpointOverride) {
      return { ok: false, status: 0, error: "Endpoint URL required." };
    }
    const url = `${endpointOverride.replace(/\/$/, "")}/models`;
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${apiKey}` },
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
      model: defaultModel,
    };
  }
  if (slug === "elevenlabs") {
    const res = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": apiKey },
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.ok ? undefined : await safeErr(res),
    };
  }
  // platform_default: nothing to test client-side; rely on platform key.
  return { ok: false, status: 0, error: `Unsupported provider: ${slug}` };
}

async function safeErr(res: Response): Promise<string> {
  try {
    const t = await res.text();
    return t.slice(0, 240);
  } catch {
    return `HTTP ${res.status}`;
  }
}

/**
 * Workspace AI usage snapshot for the current billing period.
 * Returns null when not configured (no limit row).
 */
export interface AiUsageSnapshot {
  scope: string;
  monthly_action_limit: number | null;
  current_actions: number;
  current_tokens: number;
  current_cost_cents: number;
  alert_threshold_pct: number;
  hard_block_on_limit: boolean;
  current_period_start: string;
  current_period_end: string;
}

export async function getAiUsageSnapshot(
  scope: "workspace" | string = "workspace"
): Promise<AiUsageSnapshot | null> {
  if (!supabaseConfigured()) return null;
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("ai_usage_limits")
    .select(
      "scope,monthly_action_limit,current_actions,current_tokens,current_cost_cents,alert_threshold_pct,hard_block_on_limit,current_period_start,current_period_end"
    )
    .eq("workspace_id", ctx.workspace.id)
    .eq("scope", scope)
    .maybeSingle();
  return (data as AiUsageSnapshot | null) ?? null;
}
