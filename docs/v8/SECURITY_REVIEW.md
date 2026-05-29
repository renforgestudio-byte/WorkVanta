# WorkVanta V8 — Security Review (Phase 8)

Reviewed across all 24 migrations and `src/`. Posture below reflects the codebase at the end of Phase 7.

## Summary

| Area | Status |
|---|---|
| Tenant isolation (RLS) | ✅ 151/151 tables RLS-enabled (114 literal + 37 via dynamic loops in 0020–0024) |
| Service-role key exposure | ✅ never imported by a `"use client"` file; `admin.ts` is `server-only` |
| Secret exposure to browser | ✅ no `STRIPE_SECRET`/`ANTHROPIC`/`*_SECRET` referenced in any client component |
| Server-only guards | ✅ admin, server, encryption, dispatcher, webhooks, super-admin, audit, feature-flags, stripe all `import "server-only"` |
| Unsafe HTML / SVG | ✅ no `dangerouslySetInnerHTML` in app code; SVG passes `sanitizeSvg` on ingest |
| Super Admin | ✅ two-factor (env email + DB flag), one-account `seed_super_admin`, self-elevation trigger blocks user-session writes |
| Webhook idempotency | ✅ Stripe + Meta dedupe via `webhook_events unique(provider, idempotency_key)` |
| Webhook signature verification | ✅ Stripe HMAC-SHA256; Meta `x-hub-signature-256` |
| AI key storage | ✅ AES-GCM encrypted at rest (`WORKSPACE_AI_KEY_ENC`), decrypted server-side only; `integration_oauth_tokens` super-admin-RLS only |
| PHI | ✅ feature-flag gated + per-view `phi_access_logs`; BAA required before enabling (documented) |
| No fake data / states | ✅ honest setup-required / queued / not-connected states throughout |

## Verified controls

1. **Cross-tenant reads/writes** — every workspace table uses `is_workspace_member(workspace_id)` for SELECT and `can_write_workspace(workspace_id)` for writes. The RLS verification suite (`supabase/tests/rls_verification.sql`) asserts a member of Workspace A cannot read or write Workspace B rows (contacts + properties tested as representatives of the uniform pattern).

2. **Super Admin** — `/admin/layout.tsx` calls `requireSuperAdmin()` (env email match AND `profiles.is_super_admin`). Elevation happens once via the security-definer `seed_super_admin()`, which refuses a second account. A trigger blocks `is_super_admin` changes from a user session (service-role only).

3. **Service role** — only reachable through `createAdminClient()` in `server-only` modules and route handlers (webhooks, cron, CMS media upload, super-admin elevation). Never bundled to the client.

4. **AI BYOK** — keys encrypted with AES-GCM; the dispatcher decrypts server-side, calls the provider, records `ai_usage_events`, and enforces `consume_ai_usage()` before spending. PHI feature keys are hard-blocked until workspace compliance opt-in.

5. **Webhooks** — both inbound webhooks verify the provider signature before processing and record an idempotency row first, returning early on replay.

## Findings / hardening backlog (non-blocking)

| # | Finding | Severity | Recommendation |
|---|---|---|---|
| 1 | SVG sanitizer is regex-based, not DOM-based | Low | Swap to a DOM-based lib (e.g. DOMPurify in a worker) if hostile SVG uploads become a real vector |
| 2 | `consume_ai_usage` decrements before the provider call | Low | Add a refund path on provider error to avoid slight over-counting |
| 3 | Healthcare RLS is workspace-member level (not per-treating-provider) | Medium (healthcare only) | Add provider-scoped row policies before storing real PHI; keep `healthcare_module` off until BAA + this hardening |
| 4 | Add-on "active" state not yet reconciled from Stripe | Medium | Wire `checkout.session.completed` → `subscription_items` upsert (table exists, 0018) |
| 5 | `types.ts` is a permissive hand shape; `.from()` is not type-checked against the schema | Low | Regenerate with `supabase gen types` post-deploy for compile-time table/column safety |
| 6 | No automated unit/E2E test runner wired (Vitest/Playwright) | Low | Add in a follow-up; manual QA scripts documented in QA_CHECKLIST.md, RLS covered by SQL suite |

## Sign-off criteria

Production sign-off requires: build gates green, RLS suite green, super-admin one-account confirmed, Stripe/AI honest-state checks, and — for healthcare tenants — a signed BAA plus finding #3 addressed.
