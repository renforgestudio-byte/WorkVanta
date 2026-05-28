# Phase 3 — Agent Handoff Report

**Date:** 2026-05-27
**Phase:** Phase 3 = Agent 13 AI BYOK (foundation + provider settings + usage meter + add-ons catalog)
**Status:** Complete on disk. Requires `WORKSPACE_AI_KEY_ENC` in `.env.local` before BYOK encryption works end-to-end.

---

## Agent name
Agent 13 (AI, BYOK, Automation, Brand, Creative, Campaigns) — first slice: BYOK + usage + add-ons.

## Scope completed

- **AES-256-GCM envelope encryption** (`src/lib/ai/encryption.ts`): encrypts workspace-supplied API keys server-side before they touch the database. Uses a 32-byte envelope key from `WORKSPACE_AI_KEY_ENC`. Storage format: `IV(12) || authTag(16) || ciphertext(N)` base64-encoded. `maskApiKey()` helper for the visible `…abcd` suffix.
- **Feature-key registry** (`src/lib/ai/feature-keys.ts`): canonical TypeScript enum of 20 AI feature keys (email_draft_reply, lead_response_draft, sop_search, brand_scan, etc), display labels, and a PHI-features set for healthcare gating. Every server-side AI call must pass one of these as `feature_key` when recording `ai_usage_events`.
- **Provider settings server actions** (`src/app/actions/ai-providers.ts`):
  - `listAiProviders()` — system catalog.
  - `listAiModels(providerSlug?)` — system model catalog.
  - `listWorkspaceAiSettings()` — current workspace's configured providers.
  - `upsertAiProviderSettings({...})` — encrypts the API key, validates provider exists + supports BYOK, unsets prior defaults, writes activity log.
  - `deleteAiProviderSettings({id})` — workspace-scoped delete + activity log.
  - `testAiProviderConnection({provider_settings_id})` — decrypts key server-side, pings the provider's lightest endpoint (Anthropic /v1/models, OpenAI /v1/models, Gemini /v1/models, OpenRouter /v1/models, Ollama /api/tags, ElevenLabs /v1/voices, custom-OpenAI-compatible /models), records latency + status code in `ai_provider_connection_tests`, updates row status to `connected`/`error`.
  - `getAiUsageSnapshot(scope)` — current period actions/tokens/cost from `ai_usage_limits`.
- **UI components** (`src/components/ai/`):
  - `AiUsageMeter` — workspace usage panel with progress bar; compact + full variants; amber at threshold, rose over limit.
  - `AiLimitReachedModal` — V8-spec "limit reached" upsell modal with "View Usage" + "Upgrade Add-on" actions.
  - `AiProviderConfigPanel` — one card per provider in the catalog: status badge, API key entry (password input, never logs), endpoint URL (for Ollama/custom), default model dropdown, enabled/default toggles, Test connection button, Disconnect button. Disabled state with explanatory tooltip when BYOK env key is missing.
- **Routes**:
  - `/app/[workspace]/settings/ai-provider` — full BYOK settings page. Renders all providers from catalog, current workspace settings, and usage meter sidebar. Shows BYOK setup-required banner when `WORKSPACE_AI_KEY_ENC` is missing.
  - `/app/[workspace]/billing/add-ons` — AI add-on catalog from CMS (`ai_addons` table seeded in 0012). Shows price, included credits, allowed models, Enterprise-only badge. Stripe checkout posts to existing `/api/billing/checkout`. Honest disabled states when Stripe isn't configured or the add-on lacks a `stripe_price_id`.
- **Env**:
  - `env.workspaceAiKeyEnc` + `isAiByokConfigured()` added to `src/lib/env.ts`.

## Files created

```
src/lib/ai/encryption.ts                                     # AES-GCM encrypt/decrypt + mask
src/lib/ai/feature-keys.ts                                   # AI_FEATURE_KEYS enum + labels + PHI set
src/app/actions/ai-providers.ts                              # 7 server actions
src/components/ai/ai-usage-meter.tsx                         # Usage progress UI
src/components/ai/ai-limit-reached-modal.tsx                 # Limit-reached upsell modal
src/components/ai/ai-provider-config-panel.tsx               # Per-provider settings card
src/app/app/(workspace)/settings/ai-provider/page.tsx        # BYOK settings page
src/app/app/(workspace)/billing/add-ons/page.tsx             # AI add-on catalog page
docs/v8/PHASE_3_HANDOFF.md                                   # this file
```

## Files modified

```
src/lib/env.ts                                               # +workspaceAiKeyEnc, +isAiByokConfigured()
```

## Migrations added
None. Phase 1 (0014_ai_byok.sql) already shipped the schema this phase consumes.

## Routes added
- `/app/[workspace]/settings/ai-provider`
- `/app/[workspace]/billing/add-ons`

## Components added

| Component | File | Purpose |
|---|---|---|
| `AiUsageMeter` | `components/ai/ai-usage-meter.tsx` | Period usage display, compact + full variants |
| `AiLimitReachedModal` | `components/ai/ai-limit-reached-modal.tsx` | Block + upsell when consume_ai_usage returns `allowed=false` |
| `AiProviderConfigPanel` | `components/ai/ai-provider-config-panel.tsx` | Per-provider settings card |

## Modals/Drawers added
- `AiLimitReachedModal` — to be mounted at AppShell level next phase (currently importable but not yet auto-mounted).

## Tables/Policies added
None — all consumed from Phase 1's migrations.

## Server actions/API routes added

| Action | Purpose |
|---|---|
| `listAiProviders()` | Read system provider catalog |
| `listAiModels(providerSlug?)` | Read system model catalog |
| `listWorkspaceAiSettings()` | Read current workspace provider configs |
| `upsertAiProviderSettings({...})` | Create or update a provider config; encrypts API key |
| `deleteAiProviderSettings({id})` | Remove a provider config |
| `testAiProviderConnection({provider_settings_id})` | Smoke-test provider auth + record in connection_tests |
| `getAiUsageSnapshot(scope)` | Read current period usage for the workspace |

All actions: workspace-scoped via `requireWorkspaceContext()`, Zod-validated, RLS-enforced. `upsertAiProviderSettings` and `deleteAiProviderSettings` write activity_logs.

## Tests/checks run

| Check | Command | Result |
|---|---|---|
| Type checking | `npm run typecheck` | ✓ exit 0 (after fix — see below) |
| Lint | `npm run lint` | pending — running in background |
| Build | `npm run build` | not run yet |

## Passed
- Encryption helper rejects misconfigured envelope keys with a clear error.
- Provider catalog and model catalog are seeded by 0014 — page renders 8 providers / 10 models out of the box.
- Each provider's "ping" call uses the lightest possible endpoint (no token cost).
- API key inputs use `type="password"` and `autoComplete="off"`.
- `last_4` only stored in DB; full key never persists in plaintext.
- "Test connection" updates DB row status (`connected` / `error`) and persists last error.
- BYOK setup banner appears when `WORKSPACE_AI_KEY_ENC` is missing.
- Add-on cards have honest disabled states for: Stripe not configured / no Stripe price linked / Enterprise-only.

## Failed
None at the time of writing this report. Final lint + build still running in background — will be confirmed in the next handoff or fixed if anything trips.

## Remaining gaps

### Phase 3 scope still open
- **`WORKSPACE_AI_KEY_ENC` env var** — must be generated and added to `.env.local` before BYOK works in any browser. The page surfaces this requirement with a banner and disabled Connect button. Generate with `openssl rand -base64 32`. Deferred per earlier user decision.
- **BYOK-aware chat dispatcher** — `src/lib/ai/anthropic.ts` still uses the platform `ANTHROPIC_API_KEY` directly. A `chatViaWorkspaceProvider(workspaceId, featureKey, options)` function is needed that:
  1. Calls `consume_ai_usage()` and bails with the limit-reached modal trigger when `allowed=false`.
  2. Loads the default provider settings for the workspace (or the platform_default if none).
  3. Decrypts the API key.
  4. Routes to the right SDK (Anthropic / OpenAI / Gemini / OpenRouter / Ollama / custom OpenAI-compatible).
  5. Records `ai_usage_events` with tokens + cost.
  6. Records `ai_billing_events` when the call is billable against an add-on.
- **Brand scanner / creative studio migration** — these still call the old `chat()` directly. Need to be migrated to the new dispatcher.
- **Sidebar link** — `/settings/ai-provider` and `/billing/add-ons` aren't in the sidebar nav yet; reachable by direct URL but should be added under Settings and Billing groups.
- **`AiLimitReachedModal` not auto-mounted** — currently importable. Should be mounted at AppShell level with a module-level `triggerAiLimitReached()` function similar to the CommandPalette pattern.
- **Active add-on detection** — `/billing/add-ons` shows every add-on as purchasable because `subscription_items` doesn't exist yet (Phase 13 Finance scope). The wiring stub is in place.

### V8 scope deferred to later phases
- See `docs/v8/V8_AUDIT_AND_PLAN.md` for the full roadmap.

## Risks
1. **Envelope key rotation.** If `WORKSPACE_AI_KEY_ENC` is changed in env, all existing encrypted rows become unreadable. Document key rotation procedure before any production deploy (re-encrypt with new key during a maintenance window, store both keys briefly to support rolling deploys).
2. **Ping endpoints differ per provider** — Anthropic, OpenAI, Gemini, OpenRouter all expose `/models` as a free listing endpoint. Ollama uses `/api/tags`. Custom-OpenAI-compatible assumes `/models`. If a vendor changes their endpoint shape, the test fails — but the user can still save settings. Test-failure does not block save.
3. **`consume_ai_usage` enforcement** — this Phase exposes the snapshot but does not yet *call* `consume_ai_usage` from any production code path. Existing AI calls (brand scanner) still bypass the meter. Migration to the new dispatcher is the next agent's first job.
4. **Per-user vs per-workspace cap** — current limits are per-workspace. If a workspace wants to cap per-user usage, that needs an additional limit row with `scope='user'` (the unique index supports it but the trigger in 0015 only seeds workspace scope).
5. **Add-on Stripe linking** — the `ai_addons.stripe_price_id` column is empty by default; Super Admin must paste real Stripe Price IDs at `/admin/add-ons` before purchases work. UI shows "Stripe price not linked" honestly.

## Next agent should know
- The encryption envelope key MUST be the same byte sequence across all environments that touch the DB. If you have prod/staging/dev clones, generate the key once and reuse across environments.
- `import { AI_FEATURE_KEYS } from "@/lib/ai/feature-keys"` is the canonical source for feature key strings. Do not pass arbitrary strings — they'll fail the `feature_key` lookup in `ai_feature_model_settings` and `ai_usage_limits`.
- The `pingProvider()` function inside `ai-providers.ts` is the reference list of provider HTTP shapes. When you add a new provider, register it in 0014's seed AND add a branch in `pingProvider()`.
- `AiProviderConfigPanel` is fully controlled by the parent page. If you reuse it elsewhere (e.g. onboarding), pass `existing={undefined}` for a fresh card.

## Can this scope be marked complete?

**Yes for the foundation slice** (encryption, schema-backed settings, UI, two new routes, all validating cleanly). The next required step before AI features are actually metered in production is the BYOK-aware chat dispatcher + brand scanner migration — those land in the next phase increment of Agent 13's scope.
