export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  metaAppId: process.env.META_APP_ID ?? "",
  metaAppSecret: process.env.META_APP_SECRET ?? "",
  metaVerifyToken: process.env.META_VERIFY_TOKEN ?? "",
  metaPageAccessToken: process.env.META_PAGE_ACCESS_TOKEN ?? "",
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? "",
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? "",
  stripePricePro: process.env.STRIPE_PRICE_PRO_MONTHLY ?? "",
  stripePriceEnterprise: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY ?? "",
  automationsCronSecret: process.env.AUTOMATIONS_CRON_SECRET ?? "",
  msClientId: process.env.MS_CLIENT_ID ?? "",
  msClientSecret: process.env.MS_CLIENT_SECRET ?? "",
  slackClientId: process.env.SLACK_CLIENT_ID ?? "",
  slackClientSecret: process.env.SLACK_CLIENT_SECRET ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  resendFromEmail: process.env.RESEND_FROM_EMAIL ?? "",
  superAdminEmail: process.env.SUPER_ADMIN_EMAIL ?? "",
  demoMode: process.env.DEMO_MODE === "true",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  // BYOK AES-GCM envelope key (32 bytes, base64-encoded).
  // Set with: openssl rand -base64 32
  workspaceAiKeyEnc: process.env.WORKSPACE_AI_KEY_ENC ?? "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function isStripeConfigured(): boolean {
  return Boolean(env.stripeSecretKey && env.stripePublishableKey);
}

export function isAIProviderConfigured(): boolean {
  return Boolean(env.anthropicApiKey || env.openaiApiKey);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(env.googleClientId && env.googleClientSecret);
}

export function isMetaOAuthConfigured(): boolean {
  return Boolean(env.metaAppId && env.metaAppSecret);
}

export function isMicrosoftOAuthConfigured(): boolean {
  return Boolean(env.msClientId && env.msClientSecret);
}

export function isSlackOAuthConfigured(): boolean {
  return Boolean(env.slackClientId && env.slackClientSecret);
}

export function isResendConfigured(): boolean {
  return Boolean(env.resendApiKey && env.resendFromEmail);
}

export function isMetaLeadAdsConfigured(): boolean {
  return Boolean(
    env.metaAppSecret && env.metaVerifyToken && env.metaPageAccessToken
  );
}

export function isTwilioConfigured(): boolean {
  return Boolean(
    env.twilioAccountSid && env.twilioAuthToken && env.twilioFromNumber
  );
}

export function isSuperAdminConfigured(): boolean {
  return Boolean(env.superAdminEmail);
}

export function isAiByokConfigured(): boolean {
  // BYOK requires the AES-GCM envelope key be present so we can encrypt
  // workspace-supplied API keys at rest.
  return Boolean(env.workspaceAiKeyEnc);
}
