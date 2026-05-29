# WorkVanta V8 — Deployment Checklist

Go-live runbook. Work top to bottom; nothing below a section ships until that section's items are green.

## 0. Build gates (must all pass on the deploy branch)

```bash
npm install --legacy-peer-deps   # react-hook-form, @tanstack/react-table, stripe added in Phase 1
npm run lint                     # expect: 0 errors
npm run typecheck                # expect: 0 errors
npm run build                    # expect: exit 0, ~163 routes
```

## 1. Supabase

- [ ] Create the Supabase project (or link an existing one): `npx supabase link`
- [ ] Apply migrations in order: `npx supabase db push` (0001 → 0024)
- [ ] Generate types and replace the placeholder:
      `npx supabase gen types typescript --linked > src/lib/supabase/types.ts`
      (the committed file is a permissive hand-written shape — regenerate for full type safety)
- [ ] Run the RLS verification suite: `psql "$DATABASE_URL" -f supabase/tests/rls_verification.sql`
      → expect `✅ ALL RLS VERIFICATION TESTS PASSED`
- [ ] Confirm Storage buckets exist (created by migration 0007): `workspace-logos`, `brand-assets`,
      `documents`, `creative-projects`, `user-avatars`

### Required env (core)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-only; powers super-admin elevation, webhooks, CMS media upload
SUPER_ADMIN_EMAIL=                # the ONE account allowed into /admin
NEXT_PUBLIC_APP_URL=https://...
```

## 2. Super Admin bootstrap

- [ ] Sign up with the `SUPER_ADMIN_EMAIL` address
- [ ] Visit `/admin` once — the guard calls `seed_super_admin()` via the service role and flips
      `profiles.is_super_admin = true` for that single account
- [ ] Confirm a second, different account is redirected away from `/admin`
- [ ] Publish baseline CMS content: home, features, pricing, about, contact, legal pages (`/admin/cms`)

## 3. Stripe (billing + AI add-ons)

```
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_PRO_MONTHLY=
STRIPE_PRICE_ENTERPRISE_MONTHLY=
```
- [ ] Create products + prices for each plan; paste price IDs into `/admin/pricing`
- [ ] Create prices for each AI add-on; paste into `/admin/add-ons` (`stripe_price_id`)
- [ ] Register the webhook endpoint → `https://<host>/api/billing/webhook`
      (events: `customer.subscription.*`, `invoice.*`, `checkout.session.completed`)
- [ ] Verify signature: the route rejects unsigned/invalid payloads (400) and dedupes replays
- [ ] Until configured, billing UI shows honest "Stripe not configured" — no fake checkout

## 4. AI (platform default + BYOK)

```
ANTHROPIC_API_KEY=                # platform default provider (or OPENAI_API_KEY)
OPENAI_API_KEY=
WORKSPACE_AI_KEY_ENC=             # 32-byte base64; openssl rand -base64 32 — required for BYOK key encryption
```
- [ ] Seed `ai_provider_catalog` + `ai_model_catalog` from `/admin/ai-providers`
- [ ] Confirm `/app/ai` shows the working chat when a provider is connected, setup-required otherwise
- [ ] Confirm AI usage decrements in `/settings/ai/usage` after a chat turn

## 5. OAuth integrations (per provider, optional at launch)

```
GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
MS_CLIENT_ID / MS_CLIENT_SECRET
SLACK_CLIENT_ID / SLACK_CLIENT_SECRET
META_APP_ID / META_APP_SECRET / META_VERIFY_TOKEN / META_PAGE_ACCESS_TOKEN
```
- [ ] Register redirect URIs: `https://<host>/api/oauth/<provider>/callback`
- [ ] Meta Lead Ads webhook → `https://<host>/api/meta/leads` (verify token + `x-hub-signature-256`)
- [ ] Integration cards show real states (`not_connected`/`needs_config`/`connected`/`error`) — never fake "connected"

## 6. Comms (optional)

```
RESEND_API_KEY / RESEND_FROM_EMAIL      # transactional + auth recovery emails
TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER
```
- [ ] Configure Supabase Auth email templates (verification, password reset) in the dashboard

## 7. Feature flags / verticals

- [ ] `/admin/feature-flags` — enable only the verticals this deployment serves
- [ ] **Healthcare**: keep `healthcare_module` OFF until a BAA is signed with Supabase + the AI provider.
      The module banner + migration 0022 header both state this. PHI access is logged regardless.

## 8. Final go-live gate

- [ ] All four build gates pass (§0)
- [ ] RLS verification suite passes (§1)
- [ ] `/api/health` returns `status: ok` with expected service flags
- [ ] Super-admin one-account access confirmed; second account blocked
- [ ] No fake data, no fake "connected" states, no hardcoded pricing/CMS content (verified in SECURITY_REVIEW.md)
- [ ] Vendor logos: PNG/WebP official assets or text-only cards; no AI-generated logos
- [ ] Backups + point-in-time recovery enabled on the Supabase project
