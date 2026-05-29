import "server-only";
import { cookies } from "next/headers";
import { createServerClient as createSSRClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";

export async function createServerClient() {
  const cookieStore = await cookies();

  return createSSRClient(
    env.supabaseUrl,
    env.supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          toSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[]
        ) {
          try {
            toSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as never)
            );
          } catch {
            // Server Components cannot mutate cookies; handled by middleware.
          }
        },
      },
    }
  );
}

export function supabaseConfigured(): boolean {
  return isSupabaseConfigured();
}

// Alias matching the canonical Supabase SSR naming. Prefer this name in new
// code; `createServerClient` is retained for existing call sites.
export { createServerClient as createServerSupabaseClient };
