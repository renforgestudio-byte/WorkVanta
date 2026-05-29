import "server-only";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Platform feature flags (seeded in migration 0012). Verticals like Healthcare
 * are gated by these so a workspace only sees a module when the platform has
 * enabled it. Healthcare additionally requires a signed BAA before production
 * use — the flag being on is necessary but not sufficient for real PHI.
 *
 * Flags are global (enabled_globally + rollout_percentage). Per-workspace
 * targeting can layer on later; for now we read the global toggle.
 */
export type ModuleFlag =
  | "healthcare_module"
  | "home_care_module"
  | "field_service_module"
  | "local_business_module"
  | "public_blog"
  | "public_updates"
  | "ai_addons_visible"
  | "platform_banner_enabled";

export async function isModuleEnabled(key: ModuleFlag): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("feature_flags")
    .select("enabled_globally")
    .eq("key", key)
    .maybeSingle();
  return Boolean((data as { enabled_globally: boolean } | null)?.enabled_globally);
}

/** Batch read several flags in one round trip. */
export async function getModuleFlags(
  keys: ModuleFlag[]
): Promise<Record<string, boolean>> {
  if (!supabaseConfigured()) return {};
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("feature_flags")
    .select("key,enabled_globally")
    .in("key", keys);
  const out: Record<string, boolean> = {};
  for (const row of (data ?? []) as { key: string; enabled_globally: boolean }[]) {
    out[row.key] = Boolean(row.enabled_globally);
  }
  return out;
}
