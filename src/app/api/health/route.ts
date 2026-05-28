import { NextResponse } from "next/server";
import {
  isAIProviderConfigured,
  isStripeConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export function GET() {
  return NextResponse.json({
    status: "ok",
    services: {
      supabase: isSupabaseConfigured() ? "configured" : "not_configured",
      stripe: isStripeConfigured() ? "configured" : "not_configured",
      ai_provider: isAIProviderConfigured() ? "configured" : "not_configured",
    },
    timestamp: new Date().toISOString(),
  });
}
