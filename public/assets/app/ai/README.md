# app/ai/ — AI assistant + BYOK + usage references

Used by:
- `/app/ai` AI assistant chat (Phase 7)
- `/app/settings/ai-provider` workspace BYOK setup
- `/app/billing/add-ons` AI add-on purchase UI
- `/admin/ai-providers` super-admin provider catalog

Expected assets (PNG/WebP only):
- `ai-assistant-dashboard-interface-preview.webp` (already present in `app/core/`)
- `ai-usage-byok-settings.webp` — workspace AI provider settings
- `ai-provider-catalog.webp` — admin catalog of supported providers
- `ai-limit-reached-state.webp` — full-page limit-reached state

Rules:
- Never put real API keys into mockups or fixtures.
- AI provider logos must come from each provider's official brand kit.
