# WorkVanta V8 — Audit Report + Phase Plan

Generated: 2026-05-27 by Agent 00 (Master Orchestrator) + Agent 01 (Architecture Audit).
Source of truth for V8 scope: `~/Downloads/workvanta-v8-updated-docx-and-asset-manifest/` + `~/Downloads/WorkVanta_Detailed_System_Architecture_Component_Modal_Visual_Reference_V8_Updated.md`.

---

## 1. Current State Snapshot

**Stack (matches V8 required stack):** Next.js 15 App Router · React 19 RC · TS strict · Tailwind · Supabase SSR + Postgres + Storage · Zod · Recharts · Lucide · Sonner · Resend · Stripe · Anthropic · OpenAI · Google/MS/Slack/Meta OAuth · Twilio.

**Build state:** Lint ✓ · Typecheck ✓ · Build ✓ · 41 routes compiled (per `AUDIT_REPORT.md`).

**Env credentials present (`.env.local`):** Supabase URL/anon/service-role · `SUPER_ADMIN_EMAIL` · Stripe (secret + publishable + webhook + 2 price IDs) · Anthropic · OpenAI · Google OAuth · MS OAuth · Slack OAuth · Meta App + Page + Verify · Twilio · Resend · automation cron secret · `DEMO_MODE`.
> Note: env vars are *set in .env.local* — they are NOT confirmed to be linked to a live Supabase project. AUDIT_REPORT.md still flags "No Supabase project linked yet" as the #1 blocker.

**Existing migrations (12):** 0001 extensions/helpers · 0002 identity/workspaces · 0003 CRM/pipeline · 0004 productivity · 0005 knowledge/brand/creative · 0006 marketing ops · 0007 storage/catalog · 0008 meta lead ads · 0009 super admin foundation · 0010 CMS core · 0011 RBAC/notifications · 0012 phase2 CMS extras.

**Sprints completed (5):**
1. Foundation, SSR, RLS, 38 tables, AppShell.
2. Inline create drawers, mobile nav, doc upload, Stripe portal+webhook, Google OAuth.
3. Anthropic brand scanner, MS+Slack OAuth, member invites, Resend email, pipeline DnD.
4. Meta Lead Ads webhook, Twilio SMS, settings admin actions, automation dispatcher, asset rename.
5. Sub-dashboards (clients/tasks/timesheets), real `WorkspaceSwitcher`, sidebar restructure.

### 1.1 Existing routes (full inventory)

**Public marketing (`(marketing)`):** `/`, `/about`, `/contact`, `/pricing`, `/privacy`, `/security`, `/terms`.
**Auth (`(auth)`):** `/login`, `/signup` · auxiliary: `/auth/callback`, `/auth/signout`, `/invite/[token]`.
**Onboarding:** `/app/onboarding` (single route — needs V8 step expansion).
**Workspace (`/app/(workspace)`):** `automations`, `billing`, `brand`, `brand-studio`, `calendar`, `campaigns`, `clients` (+`active`, `all`, `health`), `companies`, `contacts`, `creative-studio`, `crm`, `documents`, `inbox`, `integrations` (+`[provider]`), `leads`, `meetings`, `pipeline`, `profile` (+`security`), `quick-create`, `reports`, `security`, `settings` (+`team`), `sops` (+`[id]`), `tasks` (+`all`, `my`, `reports`), `timesheets` (+`approvals`, `team`).
**Super Admin (`/admin`):** `add-ons`, `audit`, `billing`, `cms`, `faqs`, `feature-flags`, `industries`, `integrations`, `legal`, `pricing`, `testimonials`, `updates`, `users`, `workspaces`.
**API:** `automations`, `billing`, `documents`, `health`, `meta`, `oauth`, `profile`, `workspace`.

### 1.2 Existing libs

`src/lib/` → `ai`, `auth`, `email`, `oauth`, `services`, `sms`, `supabase`. Has `workspace-context.ts` SSR helper, `env.ts` configured-flag helpers, services per module.

---

## 2. V8 Gap Report (grouped by V8 implementation agent)

### Agent 02 — Database / RLS / RBAC
- **OK:** 12 migrations, 38 tables with RLS, helper functions (`is_workspace_member`, `has_workspace_role`, `can_manage_workspace`, `can_write_workspace`), SSR clients, audit auto-profile trigger.
- **GAP:** V8 messaging schema (`message_threads`, `messages`, `message_attachments`, `delivery_logs`, `webhook_events`, `sync_jobs`) — not present in migrations 0001–0012.
- **GAP:** V8 AI BYOK schema (`ai_provider_catalog`, `workspace_ai_provider_settings`, `ai_model_catalog`, `ai_usage_limits`, `ai_usage_events`, `ai_billing_events`).
- **GAP:** V8 vertical-module tables (real estate properties/units/tenants/leases/transactions/showings; contractors estimates/quotes/work-orders/safety/POs; healthcare patients/encounters/care-plans/lab-results/PHI audit).
- **GAP:** Saved-views and column-prefs tables (`saved_views`, `user_table_preferences`).
- **GAP:** Audit needs verification that **every** workspace-owned table has `workspace_id, created_by, created_at, updated_at, deleted_at` and matching RLS (per V8 §4.3).

### Agent 03 — Design System / UI Shell / Assets
- **OK:** `AppShell`, `AdminShell`, `Sidebar`, `Topbar`, `WorkspaceSwitcher` real, sub-dashboards, brand tokens, mobile drawer.
- **GAP:** Public asset folder structure does NOT match user's requested V8 layout. Current: `public/assets/workvanta/{brand,dashboard-references,icons,landing,vendor-logos}`. Required: `public/assets/{brand, public/{home,pricing,about,contact,solutions,blog}, app/{core,crm,messages,tasks,calendar,documents,sops,automations,campaigns,finance,real-estate,contractors,healthcare,settings,admin}, integrations/logos}`. Needs reorg + asset remap from `WorkVanta_Visual_Asset_Manifest_V8_Updated.csv`.
- **GAP:** V8 added-v8 assets (`assets/app/messaging/*`, `assets/integrations/{google,microsoft,meta}/*`, `assets/app/ai/*`, `assets/app/shared/*`) — not yet copied/mapped.
- **GAP:** Visual asset source folder (`workvanta_structured_visual_assets_for_claude_under30mb`) is currently sitting INSIDE the project root — it's source material, not deployable assets. Needs decision: copy mapped subset into `public/assets/`, leave source folder where it is or move it outside the repo.

### Agent 04 — CMS / Super Admin
- **OK:** All 14 admin sub-routes exist (add-ons, audit, billing, cms, faqs, feature-flags, industries, integrations, legal, pricing, testimonials, updates, users, workspaces).
- **GAP:** Need to confirm each admin route enforces `requireSuperAdmin()` (email + role === 'super_admin'). To be verified by Agent 04 spot-check.
- **GAP:** Need to confirm all admin mutations write `audit_logs` rows.
- **GAP:** "Platform banners" + "integration catalog" admin UIs — integration catalog admin exists but completeness vs V8 unverified.

### Agent 05 — Public Marketing Site
- **OK:** `/`, `/about`, `/contact`, `/pricing`, `/privacy`, `/security`, `/terms`.
- **GAP:** `/features` — missing.
- **GAP:** `/solutions` + `/solutions/[industry]` — missing.
- **GAP:** `/blog` + `/blog/[slug]` — missing.
- **GAP:** `/updates` (changelog) — missing.
- **GAP:** All public pages must render from `cms_pages`/`cms_sections` (CMS-powered) — needs verification that existing pages are not partially hardcoded.

### Agent 06 — Auth / Onboarding
- **OK:** `/login`, `/signup`, `/invite/[token]`, `/auth/callback`, `/auth/signout`.
- **GAP:** V8 expects onboarding stepper with separate routes: `/onboarding/workplace`, `/company`, `/modules`, `/team`, `/import`, `/integrations`, `/plan`, `/complete`. Current has only `/app/onboarding` (single route).
- **GAP:** Missing: `/forgot-password`, `/reset-password`, `/verify-email`.
- **GAP:** "Other workplace type" custom-label flow (`OtherWorkplaceModal`).

### Agent 07 — Core Workspace / Shared Utilities
- **OK:** Dashboard, activity, notifications, reports, quick-create, command center routes exist (path coverage). Real KPI metric cards from Supabase.
- **GAP:** `GlobalSearch` (permission-aware, cross-record) — likely shell only, needs verification it returns real workspace-scoped results.
- **GAP:** `CommandMenu` with full keyboard shortcuts and quick-create routing.
- **GAP:** `SavedViews` reusable + `ImportWizard` + `ColumnToggle` + `ExportModal` shared utilities (per V8 added-v8 manifest).
- **GAP:** Comments / mentions / internal notes reusables (used by CRM + tasks + documents).

### Agent 08 — CRM
- **OK:** `crm`, `leads`, `pipeline`, `deals` (via pipeline), `companies`, `contacts`, `clients` with sub-dashboards.
- **GAP:** `/crm/activities` standalone route.
- **GAP:** `/crm/referrals` route.
- **GAP:** Lead conversion workflow, duplicate merge, CSV import wizard for CRM.
- **GAP:** Per-record activity timeline + comments + mentions + files + messaging linkage (V8 explicitly says CRM is not complete without these).

### Agent 09 — Tasks / Calendar / Meetings / Timesheets
- **OK:** All four module roots present, sub-dashboards for tasks (`/my`, `/all`, `/reports`) and timesheets (`/approvals`, `/team`).
- **GAP:** `/tasks/[id]` detail route — not visible in directory listing.
- **GAP:** Recurring tasks, timezone/conflict handling, Google Calendar-ready data hooks.
- **GAP:** Audit logs on critical assignment changes.

### Agent 10 — Documents / SOPs / Templates / Media / Approvals
- **OK:** `documents`, `sops`, `sops/[id]`. Upload pipeline shipped in Sprint 2.
- **GAP:** `/templates`, `/media`, `/approvals` standalone routes — likely missing.
- **GAP:** SOP builder UI vs SOP editor split.
- **GAP:** External-file references (Google Drive / OneDrive links) + version history + file permissions table verification.

### Agent 11 — Messaging / Shared Inbox  **(LARGEST V8 NET-NEW)**
- **CURRENT:** Single `/app/(workspace)/inbox` route.
- **V8 REQUIRES:** `/messages` shell + sub-routes: `internal`, `team`, `client`, `lead`, `email`, `meta`, `whatsapp`, `settings`, `healthcare`.
- **GAP:** `SharedInboxShell`, `MessageThreadList`, `MessageComposer`, `MessageBubble`, `AIDraftPanel`, `ProviderConnectionState`, `NewMessageModal`, `AssignConversationModal`, `AIDraftReplyModal`.
- **GAP:** Healthcare: `SecureMessagesPanel`, `PHIAccessNotice`, `SendSecureMessageModal`, `PHIAccessConfirmModal` with audit logs.
- **GAP:** DB: `message_threads`, `messages`, `message_attachments`, `delivery_logs`, `message_templates`, `read_receipts`, `webhook_events` with idempotency keys.
- **GAP:** Webhook handlers must be idempotent; provider states real (not_connected/needs_config/connected/expired/error/disabled/rate_limited).

### Agent 12 — Integrations / OAuth / Webhooks  **(PARTIAL — needs V8 deep-dive)**
- **OK:** Existing OAuth scaffolding for Google, MS, Slack, Meta. `/integrations` + `[provider]` route. Real connection-state UI (no fake "connected").
- **GAP:** Google Workspace as PARENT with child providers `gmail`, `drive`, `docs`, `calendar`, `sheets`, `contacts`, `meet` — per V8 each child needs its own scope toggle, status panel, and route.
- **GAP:** Microsoft 365 parent → Outlook, OneDrive, MS Calendar, Teams-ready.
- **GAP:** Meta Business parent → Pages, Messenger, Instagram DM, WhatsApp Business Cloud API.
- **GAP:** Token refresh background job, retry queue, idempotency on webhook events.
- **GAP:** Integration catalog: Salesforce, QuickBooks, Canva, Figma, Zapier/Make webhook receivers.

### Agent 13 — AI / BYOK / Automations / Brand / Creative / Campaigns
- **OK:** `automations`, `brand`, `brand-studio`, `creative-studio`, `campaigns` routes exist. Anthropic brand scanner shipped Sprint 3. AI banner when not configured.
- **GAP:** **BYOK system** — `ai_provider_catalog`, `workspace_ai_provider_settings` (encrypted via Supabase Vault or pgcrypto), `ai_model_catalog` — currently absent.
- **GAP:** `ai_usage_limits`, `ai_usage_events`, `ai_billing_events` tables + meter UI (`AIUsageMeter`, `AILimitReachedModal`).
- **GAP:** `AIProviderSelector` + `AIModelSelector` reusables.
- **GAP:** `/settings/ai-provider` and `/billing/add-ons` routes.
- **GAP:** Currently AI uses platform `ANTHROPIC_API_KEY` from env — V8 explicitly says BYOK is required and per-workspace.

### Agent 14 — Finance / Billing / Stripe
- **OK:** `/billing` route, Stripe portal + webhook handler shipped Sprint 2, real `isStripeConfigured()`.
- **GAP:** `/billing/plan`, `/billing/usage`, `/billing/invoices`, `/billing/add-ons` sub-routes (per V8).
- **GAP:** Invoices/payments/expenses/payroll/claims/owner-statements modules (V8 §8.7+).
- **GAP:** AI add-on purchase flow → AI billing-event connection.
- **GAP:** Pricing must come from CMS/Stripe sync table — not from env price IDs alone. `STRIPE_PRICE_PRO_MONTHLY` env var pattern works for bootstrap but is not the V8 long-term model.

### Agent 15 — Vertical Modules  **(LARGEST V8 SCOPE GAP)**
- **GAP — Real Estate:** properties, units, tenants, leases, rent collection, transactions, showings, listings, maintenance, commissions, owner statements, portfolios. None exist.
- **GAP — Contractors / Field Service:** projects, estimates, proposals, quotes, contracts, work orders, field jobs, field service scheduling, safety, inspections, inventory, warehouse, suppliers, vendors, logistics, assets, purchase orders, purchase requisitions. None exist.
- **GAP — Local Business:** bookings, reviews, feedback, surveys, CSAT, NPS, forms builder, form submissions, service requests. None exist.
- **GAP — Healthcare:** patients, appointments, providers, encounters, care plans, lab results, pharmacy, clinical billing, secure messages, caregiver scheduling, EVV/GPS records. None exist.
- Vertical modules represent the single largest implementation lift in V8. Recommend driving via configurable `workplace_type` — only modules for active workplace type appear in sidebar.

### Agent 16 — QA / Security / Deployment
- **OK:** lint, typecheck, build pass clean.
- **GAP:** No automated RLS boundary tests (V8 requires cross-workspace data leak tests).
- **GAP:** No Super-Admin access control tests.
- **GAP:** No Stripe webhook signature tests.
- **GAP:** No webhook idempotency tests.
- **GAP:** No accessibility audit (axe / pa11y).
- **GAP:** No env-var checklist / deployment readiness doc.

---

## 3. Recommended Implementation Order

Dependency-driven. Each agent unblocks the next. **Do not skip steps.**

| Order | Agent | Scope (one-liner) | Blocked By | Estimated tokens |
|-------|-------|-------------------|------------|------------------|
| 1 | **Agent 02 supplement** | Add missing V8 tables: messaging, AI BYOK, saved-views, verify every workspace table has soft-delete + RLS | none | medium |
| 2 | **Agent 03 supplement** | Restructure `public/assets/` to V8 layout; map manifest CSV; copy PNG/WebP from source folder; remove SVG | none | medium |
| 3 | **Agent 07 supplement** | Build `SavedViews`, `ImportWizard`, `ColumnToggle`, `ExportModal`, `GlobalSearch` (real cross-record), `CommandMenu` | 1 | medium |
| 4 | **Agent 13 BYOK** | AI BYOK tables, encrypted keys, `AIProviderSelector`/`AIModelSelector`/`AIUsageMeter`, `/settings/ai-provider`, `/billing/add-ons`, limit-reached UI | 1 | large |
| 5 | **Agent 11 Messaging** | `/messages/*` shell + sub-routes, threads/composer/AI-draft, healthcare secure msgs, webhook idempotency | 1, 4 | large |
| 6 | **Agent 12 Integrations** | Google Workspace parent+children deep-dive, MS 365 children, Meta + WhatsApp Cloud API | 1, 5 | large |
| 7 | **Agent 06 Onboarding** | Split single `/onboarding` into V8 stepper routes; add `/forgot-password`/`/reset-password`/`/verify-email`; `OtherWorkplaceModal` | 4 | small-medium |
| 8 | **Agent 05 Marketing** | Add `/features`, `/solutions`, `/solutions/[industry]`, `/blog`, `/blog/[slug]`, `/updates`; verify CMS-powered | none (parallel OK) | medium |
| 9 | **Agent 04 CMS spot-check** | Verify all `/admin/*` enforce `requireSuperAdmin()` + write `audit_logs` | none (parallel OK) | small |
| 10 | **Agent 08 CRM finishing** | `/crm/activities`, `/crm/referrals`, activity timeline+comments+mentions+files+messaging linkage | 3, 5 | medium |
| 11 | **Agent 09 Tasks finishing** | `/tasks/[id]`, recurring tasks, timezone/conflict, GCal hooks | 6 | small-medium |
| 12 | **Agent 10 Docs/SOPs finishing** | `/templates`, `/media`, `/approvals`, external-file refs, version history, file_permissions | 6 | medium |
| 13 | **Agent 15 Vertical: Real Estate** | Properties/units/tenants/leases/rent/transactions/showings/maintenance/commissions | 1, 12 | large |
| 14 | **Agent 15 Vertical: Contractors** | Projects/estimates/proposals/work-orders/field-jobs/safety/inventory/POs | 1, 12 | large |
| 15 | **Agent 15 Vertical: Local Business** | Bookings/reviews/feedback/surveys/forms/service-requests | 1, 12 | medium |
| 16 | **Agent 15 Vertical: Healthcare** | Patients/appointments/encounters/care-plans/lab-results/pharmacy/secure-msgs/PHI audit | 1, 5, 12 | large |
| 17 | **Agent 14 Finance** | Invoices/payments/expenses/payroll/claims/owner-statements; CMS-driven pricing | 1, 13 | large |
| 18 | **Agent 16 QA** | RLS boundary tests, webhook idempotency tests, accessibility audit, deployment checklist | all | medium |

---

## 4. Risks

1. **Live Supabase not linked.** AUDIT_REPORT.md still flags this — migrations exist in `supabase/migrations/` but no confirmation they have been applied to a real project. Several phases (messaging webhooks, BYOK encryption) require a live DB before they can be verified end-to-end.
2. **Token budget.** Verticals (Agent 15) are the largest single scope. Recommend splitting Real Estate / Contractors / Local Biz / Healthcare into separate runs.
3. **AI provider key currently in env.** Platform-level Anthropic key (`ANTHROPIC_API_KEY` in `.env.local`) violates V8 BYOK rule (workspace-owned + encrypted). Migration plan: keep platform key as fallback for Super Admin AI ops only; force workspace BYOK for all workspace AI calls.
4. **Asset folder confusion.** Source visual folder lives at `WorkVanta/workvanta_structured_visual_assets_for_claude_under30mb/`. Risk of accidentally serving source files as public assets. Needs explicit `.gitignore` + relocate-or-keep decision.
5. **No automated isolation tests.** A workspace_id leak is a P0 incident in multi-tenant SaaS — must be caught by automated tests before shipping. Agent 16 is mandatory before any go-live claim.
6. **V8 `/messages` will rename `/inbox`.** Existing `/inbox` route is in current sidebar; redirect logic needed during migration so links don't break.

---

## 5. Recommended Next Phase

**Phase 1 = Agent 02 supplement + Agent 03 supplement (assets reorg).**

Rationale: every later agent depends on missing DB tables (messaging/AI/saved-views) AND on the correctly-mapped asset folder. These are foundational, parallelizable, and unblock 6+ downstream agents.

After Phase 1, hand to user for sign-off → run Phase 2 = Agent 07 shared utilities → Phase 3 = Agent 13 AI BYOK.

---

## 6. What I Will NOT Do Until Instructed

- Will not start implementing code yet — awaiting user phase selection.
- Will not touch `.env.local`.
- Will not run destructive operations (drop tables, force push, delete dirs).
- Will not invent V8 schema beyond what the V8 doc + manifest specify.
- Will not mark any agent "complete" until its completion gate passes.

---

## 7. Agent Handoff Report — Agent 00 + 01

**Agent name:** Master Orchestrator + Architecture Audit (combined).
**Scope completed:** Read existing repo, prior AUDIT/IMPLEMENTATION reports, V8 detailed markdown (~30%), full V8 asset manifest CSV, `.env.local` key inventory, full route tree.
**Files created:** `docs/v8/V8_AUDIT_AND_PLAN.md` (this file).
**Files modified:** none.
**Migrations added:** none.
**Routes added:** none.
**Components added:** none.
**Modals/drawers added:** none.
**Tables/policies added:** none.
**Server actions / API routes added:** none.
**Tests/checks run:** `ls`, `find`, `grep`, file reads only — no build/test/lint runs this turn.
**Passed:** N/A (audit only).
**Failed:** N/A.
**Remaining gaps:** All gaps listed in §2 above.
**Risks:** All risks listed in §4 above.
**Next agent should know:** Project is well past green-field. Existing scaffold is solid and honest. The biggest V8 net-new is messaging + verticals; the biggest "fix the foundation" item is AI BYOK.
**Can this scope be marked complete?** **Yes** — audit is bounded and deliverables are written. User decision on next phase is the gate.
