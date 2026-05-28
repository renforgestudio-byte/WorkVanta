"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { chatViaWorkspaceProvider } from "@/lib/ai/dispatcher";
import { AI_FEATURE_KEYS } from "@/lib/ai/feature-keys";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const scanSchema = z.object({
  url: z.string().url(),
});

const brandJsonSchema = z.object({
  brand_name: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  mission: z.string().nullable().optional(),
  voice: z.string().nullable().optional(),
  tone: z.string().nullable().optional(),
  primary_color: z.string().nullable().optional(),
  secondary_color: z.string().nullable().optional(),
  accent_color: z.string().nullable().optional(),
  primary_font: z.string().nullable().optional(),
  secondary_font: z.string().nullable().optional(),
});

type Result = { error?: string; ok?: boolean };

export async function scanBrandAction(formData: FormData): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase is not configured." };

  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const parsed = scanSchema.safeParse({ url: formData.get("url") });
  if (!parsed.success) {
    return { error: "Provide a valid URL (https://example.com)." };
  }

  // Fetch the page HTML (best-effort — 8s timeout)
  let pageHtml = "";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch(parsed.data.url, {
      signal: controller.signal,
      headers: { "User-Agent": "WorkVanta-BrandScanner/1.0" },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { error: `Could not fetch URL (HTTP ${res.status}).` };
    }
    pageHtml = await res.text();
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Could not fetch URL: ${err.message}`
          : "Could not fetch URL.",
    };
  }

  // Trim to a reasonable size for the model
  const snippet = stripHtml(pageHtml).slice(0, 12_000);

  const aiResult = await chatViaWorkspaceProvider({
    workspaceId: ctx.workspace.id,
    userId: ctx.user.id,
    featureKey: AI_FEATURE_KEYS.brand_scan,
    maxTokens: 1024,
    temperature: 0,
    relatedEntityType: "brand_profile",
    system:
      "You extract brand attributes from website content. Return a JSON object with these keys (use null when unknown): brand_name, tagline, mission, voice, tone, primary_color, secondary_color, accent_color, primary_font, secondary_font. Hex codes only for colors. Output JSON only — no prose, no markdown fences.",
    messages: [
      {
        role: "user",
        content: `URL: ${parsed.data.url}\n\nPage content (truncated):\n${snippet}`,
      },
    ],
  });

  if (!aiResult.ok) {
    if (aiResult.error === "limit_reached") {
      return {
        error:
          "AI usage limit reached for this billing cycle. Upgrade your AI add-on or wait until your limit resets.",
      };
    }
    if (aiResult.error === "no_provider") {
      return {
        error:
          "No AI provider connected. Configure one at /app/settings/ai-provider.",
      };
    }
    return { error: aiResult.message ?? "AI request failed." };
  }

  let json: z.infer<typeof brandJsonSchema>;
  try {
    json = brandJsonSchema.parse(JSON.parse(extractJson(aiResult.text)));
  } catch {
    return {
      error: "The AI response could not be parsed as brand JSON. Try again.",
    };
  }

  await supabase.from("brand_profiles").upsert(
    {
      workspace_id: ctx.workspace.id,
      ...json,
      scan_url: parsed.data.url,
      last_scanned_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id" }
  );

  // ai_usage_events row is already written by the dispatcher.
  // Keep the legacy ai_requests row for backwards compatibility with
  // /admin/audit reports until that screen is migrated to ai_usage_events.
  await supabase.from("ai_requests").insert({
    workspace_id: ctx.workspace.id,
    user_id: ctx.user.id,
    feature: "brand_scan",
    prompt: `Brand scan: ${parsed.data.url}`,
    response: aiResult.text.slice(0, 2_000),
    tokens_in: aiResult.inputTokens,
    tokens_out: aiResult.outputTokens,
    cost_usd: Number((aiResult.costCents / 100).toFixed(4)),
  });

  revalidatePath("/app/brand-studio");
  return { ok: true };
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) return trimmed;
  // Strip ```json fences if the model added them
  const match = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/);
  if (match) return match[1];
  // Last-ditch: take first { … } block
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first >= 0 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}
