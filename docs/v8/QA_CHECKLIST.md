# WorkVanta V8 — QA Checklist (manual test scripts)

Run after `npx supabase db push` against a live project with two test accounts
(super-admin email + a normal user). Automated unit/E2E runners are a documented
backlog item; these scripts are the interim acceptance pass. RLS isolation is
covered separately by `supabase/tests/rls_verification.sql`.

## Auth + onboarding
- [ ] Sign up → email verification screen → verify → land in onboarding
- [ ] `/forgot-password` sends a reset link; `/reset-password` sets a new password and signs in
- [ ] `/verify-email` resend works
- [ ] Onboarding creates a workspace and redirects to the dashboard
- [ ] Signing out and back in restores the active workspace (sticky cookie)

## Super Admin (one account)
- [ ] `SUPER_ADMIN_EMAIL` account reaches `/admin`; a different account is redirected to `/app`
- [ ] CMS page edit → block editor add/reorder/delete → Preview → Publish → appears on public site
- [ ] Pricing plan / AI add-on / FAQ / testimonial / industry / legal CRUD works; publish/unpublish reflected publicly
- [ ] Platform banner publish → shows on marketing + workspace shells within its time window
- [ ] AI providers + models CRUD; feature flags toggle; every change appears in `/admin/audit`

## Public site
- [ ] `/`, `/features`, `/solutions`, `/solutions/[industry]`, `/pricing`, `/about`, `/contact`, `/blog`, `/updates`, legal pages render from CMS
- [ ] Pricing reads from `pricing_plans` (no hardcoded prices); annual/monthly toggle works
- [ ] Contact form submits to `form_submissions`; honeypot rejects bots; success state shown

## Core workspace
- [ ] Dashboard metric cards reflect real Supabase counts (no static numbers)
- [ ] `/activity`, `/notifications` (mark read / mark all), `/command-center`, `/analytics` render
- [ ] Global search / command palette opens (⌘K) and respects permissions
- [ ] Tasks: create → detail → comment with @mention (recipient gets a notification) → internal note
- [ ] Documents upload via signed URL; SOPs builder + detail; templates CRUD; approvals approve/reject

## CRM
- [ ] Lead → detail → log activity (call/email) → convert to client (+ optional deal); lead marked converted
- [ ] Deal / contact / company / client detail pages show activity + comments + notes
- [ ] Duplicate merge re-points references and soft-deletes the dupe
- [ ] `/crm/deals`, `/crm/activities`, `/crm/referrals` list + create

## Verticals
- [ ] Real Estate: property detail aggregates units/leases/maintenance; rent "mark paid" works
- [ ] Finance: invoice create + detail (line items, payments); honest Stripe-not-configured payment state
- [ ] Healthcare (flag on): patient detail logs a `phi_access_logs` row on view; flag off → SetupRequired
- [ ] Field Service (flag on): project/work-order/vendor create
- [ ] Local Business (flag on): booking/service-request create; reviews + feedback render

## Integrations / AI / Billing
- [ ] Integration cards show real states; Connect disabled until OAuth env present (no fake "connected")
- [ ] AI assistant chat returns a real response when a provider is connected; usage meter increments
- [ ] At limit: chat shows the limit-reached banner with Upgrade CTA; viewer role gets permission-denied
- [ ] AI add-on "Purchase" → Stripe checkout with the add-on price (or honest setup state)
- [ ] Stripe webhook: replaying the same event id is deduped (200 duplicate); Meta leadgen replay creates no second lead
- [ ] Shared inbox: open thread → reply (internal = sent, external = queued with notice) → internal note

## Cross-cutting states
- [ ] Every list has loading / empty / error states
- [ ] Permission-denied state shows for roles lacking access (e.g. viewer on workspace settings)
- [ ] Mobile: sidebar collapses to a drawer; tables remain usable

## Final
- [ ] `/api/health` → `status: ok`
- [ ] No console errors on any primary route
- [ ] `npm run lint && npm run typecheck && npm run build` all pass
