/**
 * Canonical registry of AI feature keys.
 *
 * Every server-side AI call must pass one of these as `feature_key` when
 * recording an `ai_usage_events` row. Adding a new feature here lets the
 * Super Admin map a specific model to it via `ai_feature_model_settings`,
 * and gives the user a meaningful breakdown in the usage report.
 *
 * Keep keys snake_case and stable — they appear in the DB.
 */
export const AI_FEATURE_KEYS = {
  // Messaging / inbox
  email_draft_reply: "email_draft_reply",
  message_draft_reply: "message_draft_reply",
  message_summarize_thread: "message_summarize_thread",
  // CRM
  lead_response_draft: "lead_response_draft",
  lead_enrichment: "lead_enrichment",
  contact_enrichment: "contact_enrichment",
  // Tasks / SOPs
  sop_search: "sop_search",
  sop_step_suggestion: "sop_step_suggestion",
  task_breakdown: "task_breakdown",
  // Brand / creative
  brand_scan: "brand_scan",
  brand_voice_check: "brand_voice_check",
  creative_image_generation: "creative_image_generation",
  poster_generation: "poster_generation",
  // Campaigns / marketing
  campaign_brief: "campaign_brief",
  campaign_copy_draft: "campaign_copy_draft",
  // Reports / insights
  report_insight: "report_insight",
  dashboard_summary: "dashboard_summary",
  // Documents
  document_summarize: "document_summarize",
  document_parse: "document_parse",
  // Healthcare (gated)
  healthcare_summary: "healthcare_summary",
  healthcare_care_plan_draft: "healthcare_care_plan_draft",
  // Generic assistant chat
  assistant_chat: "assistant_chat",
} as const;

export type AiFeatureKey =
  (typeof AI_FEATURE_KEYS)[keyof typeof AI_FEATURE_KEYS];

export const ALL_AI_FEATURE_KEYS: AiFeatureKey[] = Object.values(AI_FEATURE_KEYS);

/**
 * Display labels for the feature keys (used in /settings/ai-provider and
 * the usage breakdown view).
 */
export const AI_FEATURE_LABELS: Record<AiFeatureKey, string> = {
  email_draft_reply: "Email draft reply",
  message_draft_reply: "Message draft reply",
  message_summarize_thread: "Summarize message thread",
  lead_response_draft: "Lead response draft",
  lead_enrichment: "Lead enrichment",
  contact_enrichment: "Contact enrichment",
  sop_search: "SOP search",
  sop_step_suggestion: "SOP step suggestion",
  task_breakdown: "Task breakdown",
  brand_scan: "Brand scanner",
  brand_voice_check: "Brand voice check",
  creative_image_generation: "Creative image generation",
  poster_generation: "Poster generation",
  campaign_brief: "Campaign brief",
  campaign_copy_draft: "Campaign copy draft",
  report_insight: "Report insight",
  dashboard_summary: "Dashboard summary",
  document_summarize: "Document summary",
  document_parse: "Document parsing",
  healthcare_summary: "Healthcare summary (PHI)",
  healthcare_care_plan_draft: "Care plan draft (PHI)",
  assistant_chat: "Assistant chat",
};

/**
 * Healthcare-related features require strict compliance gates (BAA in place,
 * explicit PHI-allowed setting on the workspace). The BYOK provider router
 * must refuse these unless the workspace has opted in.
 */
export const PHI_FEATURE_KEYS = new Set<AiFeatureKey>([
  "healthcare_summary",
  "healthcare_care_plan_draft",
]);
