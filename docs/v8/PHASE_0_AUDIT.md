# Phase 0 — V8 Audit & Plan

Generated 2026-05-27 against the V8.1 Strategic Agents + Complete Build skill (`workvanta-saas-full-implementation-v8-agents-strategic-build`).

**Source documents read for this audit:**
- `~/Downloads/WorkVanta_Detailed_System_Architecture_Component_Modal_Visual_Reference_V8_Updated.md` (V8 architecture detail, 3,631 lines)
- `~/Downloads/workvanta-v8-updated-docx-and-asset-manifest/WorkVanta_Full_System_Refactor_Architecture_V8_Updated.docx` (DOCX blueprint, 53 KB)
- `~/Downloads/workvanta-v8-updated-docx-and-asset-manifest/WorkVanta_Visual_Asset_Manifest_V8_Updated.csv` (asset → module map, 262 rows)
- `~/Desktop/WorkVanta_source_assets/` (PNG/WebP source assets, 14 numbered folders, ~270 files)
- `/tmp/wv-v8-skill/SKILL.md` (V8.1 strategic skill, 3,023 lines)
- Existing project at `~/Desktop/WorkVanta/` (Next.js 15 + Supabase SSR + ~15 migrations + 41+ routes)
- Existing handoffs: `docs/v8/V8_AUDIT_AND_PLAN.md`, `PHASE_1_HANDOFF.md`, `PHASE_2_HANDOFF.md`, `PHASE_3_HANDOFF.md`, `ASSET_MAP_V8.md`

This document supersedes the earlier `V8_AUDIT_AND_PLAN.md` for tracking purposes. It is the canonical Phase 0 deliverable.

---

## 1. Project Audit

### Current stack (verified against V8 required stack)
| V8 requirement | Current state |
|---|---|
| Next.js App Router | ✅ Next.js 15 |
| TypeScript (strict) | ✅ |
| Tailwind CSS | ✅ |
| shadcn/ui | ⚠️ Components built in-house under `src/components/ui/` (consistent design system, not the npm shadcn registry — matches V8 visual rules) |
| Supabase Auth / Postgres / Storage / Realtime / Edge Functions | ✅ except Edge Functions (none deployed yet — webhooks live in `/api/*`) |
| @supabase/ssr | ✅ (`src/lib/supabase/server.ts`, `browser.ts`, `middleware.ts`, `admin.ts`) |
| Stripe (subscriptions, invoices, AI add-ons, usage) | ⚠️ Stripe portal + webhook shipped Sprint 2; usage billing wiring is Phase 13 |
| Zod | ✅ used on every server action |
| React Hook Form | ❌ — server-action forms used instead (uncontrolled `name=` inputs + FormData) |
| TanStack Table | ❌ — in-house `DataTable` primitive |
| Recharts | ✅ |
| Server-side route guards | ✅ `requireWorkspaceContext()`, `requireSuperAdmin()` |
| Structured audit logs | ✅ `audit_logs` + `log_audit()` helper |
| Env-based deployment | ✅ `.env.local` with all real provider creds |

### Existing routes (count: ~50 after Phase 3)
- **(marketing)** — `/`, `/about`, `/contact`, `/pricing`, `/privacy`, `/security`, `/terms`
- **(auth)** — `/login`, `/signup`, `/auth/callback`, `/auth/signout`, `/invite/[token]`
- **Onboarding** — `/app/onboarding` (single route, not the V8 stepper)
- **App workspace** — `automations`, `billing` (+ `add-ons` per Phase 3), `brand`, `brand-studio`, `calendar`, `campaigns`, `clients` (+ `active`, `all`, `health`), `companies`, `contacts`, `creative-studio`, `crm`, `documents`, `inbox`, `integrations` (+ `[provider]`), `leads`, `meetings`, `pipeline`, `profile` (+ `security`), `quick-create`, `reports`, `security`, `settings` (+ `team`, `ai-provider` per Phase 3), `sops` (+ `[id]`), `tasks` (+ `all`, `my`, `reports`), `timesheets` (+ `approvals`, `team`)
- **Super Admin** — `add-ons`, `audit`, `billing`, `cms`, `faqs`, `feature-flags`, `industries`, `integrations`, `legal`, `pricing`, `testimonials`, `updates`, `users`, `workspaces`
- **API** — `automations`, `billing`, `documents`, `health`, `meta`, `oauth`, `profile`, `workspace`

### Existing components (key dirs)
- `app-shell/` — AppShell, Sidebar, Topbar, MobileSidebar, NotificationCenter, QuickCreateButton, UserMenu, WorkspaceSwitcher
- `admin-shell/` — AdminShell, AdminSidebar, AdminGuard
- `ui/` — 25 primitives (DataTable, FilterBar, FormField, EmptyState, ErrorState, LoadingSkeleton, Drawer, ConfirmDialog, BulkActions, ColumnToggle, MetricCard, TrendBadge, StatusCard, InsightPanel, Pagination, RowActions, SearchInput, SortHeader, Tabs, etc.)
- `shared/` (Phase 2) — CommandPalette, SavedViews, PersistentColumnToggle, ImportWizard, ExportModal
- `ai/` (Phase 3) — AiUsageMeter, AiLimitReachedModal, AiProviderConfigPanel
- `cms/`, `create/`, `pipeline/`, `tasks/`, `clients/`, `timesheets/`, `sops/`, `reports/`, `settings/`, `integrations/`, `admin/`, `leads/`

### Existing Supabase setup
- **15 migrations on disk** (0001–0015), all idempotent (`if not exists`, `on conflict do nothing`, expression-based partial indexes).
- **DB applied state:** in progress in Supabase SQL editor at time of writing. The user is applying migrations 0001 → 0015. 0001 fix landed (plpgsql), 0012 feature_flags column-count fixed, 0013 + 0015 `public.files` FK removed, 0014 IMMUTABLE index issue dropped.
- **Total tables expected after all migrations applied:** ~63 (38 pre-V8 + 25 new in 0013–0015).
- **RLS:** enabled on every workspace-scoped table, helper functions in 0001 + 0009, super-admin escape policies for platform tables.
- **Auth:** Supabase Auth + magic-link + invite tokens + OAuth callbacks for Google/MS/Slack/Meta.

### Existing CMS setup
- `cms_pages`, `cms_sections`, `cms_assets`, `testimonials`, `faqs`, `industry_solutions`, `platform_updates`, `legal_pages`, `feature_flags`, `platform_banners`, `pricing_plans`, `pricing_features`, `ai_addons` all in 0010 + 0012.
- Default content seeded (5 pricing plans, 5 AI add-ons, 6 industries, 8 FAQs, 9 feature flags, 7 cms_pages stubs).
- Super Admin CRUD shells exist at `/admin/cms`, `/admin/pricing`, `/admin/add-ons`, etc.

### Existing billing setup
- Stripe portal route and Stripe webhook (signature-verified) shipped Sprint 2.
- `/billing` page shows plan, invoices, "Manage subscription" CTA.
- `/billing/add-ons` shipped Phase 3 — CMS-driven AI add-on catalog, honest disabled state when no Stripe price ID is linked.
- `subscription_items` table NOT YET CREATED — active add-on detection deferred to Phase 13 Finance.

### Existing integrations
- 16 providers in catalog (`integrations` table) — UI shows real status from `integration_connections` per workspace.
- OAuth wired and credentials in env: Google, Microsoft, Slack, Meta.
- Stripe webhook receives + verifies; Meta Lead Ads webhook ingestion shipped Sprint 4.
- Resend wired for transactional email; Twilio for SMS.
- No fake "connected" state anywhere — verified in `AUDIT_REPORT.md`.

### Existing assets and naming quality
- After Phase 1b reorg, the structure matches the user's V8 target layout exactly:
  - `public/assets/brand/`
  - `public/assets/public/{home,pricing,about,contact,solutions,blog}/`
  - `public/assets/app/{core/{shell,dashboards}, crm, messages, tasks, calendar, work, documents, sops, automations, campaigns, brand, finance, real-estate, contractors, healthcare, settings, admin}/`
  - `public/assets/integrations/logos/`
- ~270 PNG/WebP files placed.
- Source folder relocated to `~/Desktop/WorkVanta_source_assets/` (outside repo).
- Naming convention: lowercase kebab-case, no SVG, no AI-generated vendor logos.
- Vendor logos limited to 3 official PNG/WebP (Google Workspace, Outlook, Slack) — others will render as text-only cards until officials are supplied.

### Gaps observed by category
- **Missing pages:** `/messages/*` (V8 shell — biggest net-new), `/features`, `/solutions`, `/solutions/[industry]`, `/blog`, `/blog/[slug]`, `/updates`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding/{workplace,company,modules,team,import,connect,plan,complete}` (stepper split), `/tasks/[id]`, `/templates`, `/media-library`, `/approvals`, `/finance/*` (invoices/expenses/payments/payroll/claims/owner-statements), every vertical module (`/properties/*`, `/healthcare/*`, etc.).
- **Missing components:** `MessageThreadList`, `MessageComposer`, `MessageBubble`, `AIDraftPanel`, `ProviderConnectionState`, `WhatsAppTemplateManager`, `GoogleDriveBrowser`, `OutlookThreadList`, all vertical components.
- **Missing modals/drawers:** `NewMessageModal`, `ImportContactsWizard` (CRM-specific), `MergeDuplicatesModal`, `RecurringTaskModal`, `MeetingNotesModal`, `AIProviderConnectModal` (have panel; could promote to modal), `ConnectGoogleWorkspaceModal`, `ConnectMetaBusinessModal`, `SelectWhatsAppAccountModal`, `WhatsAppTemplateEditorDrawer`, healthcare `SendSecureMessageModal`, `PHIAccessConfirmModal`.
- **Missing reusable components:** Drive file picker, calendar provider sync UI, secure-message PHI banner, healthcare audit-aware drawer wrapper.
- **Missing data tables:** Vertical module tables (covered in §6 below).
- **Static data found:** None. AUDIT_REPORT.md cross-verified.
- **Fake logic found:** None.
- **Broken routes:** None known after Phase 3 build.
- **Broken buttons/actions:** None known.
- **Duplicate components:** None.
- **UI/UX mismatch:** None known — matches WorkVanta direction per AUDIT_REPORT.
- **Security risks:** AI provider key currently lives in env (`ANTHROPIC_API_KEY`) — used as the platform_default fallback. BYOK is workspace-encrypted (Phase 3). PHI features blocked at dispatch by default until workspace flag is set.
- **RLS gaps:** None known on workspace tables. Storage policies in 0007.
- **SSR gaps:** None — every `/app/*` route is `force-dynamic` via the workspace layout.
- **Testing gaps:** No automated RLS boundary tests, no webhook idempotency tests, no E2E. Phase 14 (Agent 16) work.

---

## 2. Asset Audit

See [`docs/v8/ASSET_MAP_V8.md`](./ASSET_MAP_V8.md) for the full table.

**Counts after Phase 1b reorg:**
| Folder | File count |
|---|---|
| `brand/` | 5 |
| `integrations/` (top + logos) | 6 |
| `public/{home,about,contact,pricing,solutions}/` | 10 |
| `public/blog/` | 0 (V8 placeholder — needs source) |
| `app/admin/` | 3 |
| `app/automations/` | 3 |
| `app/brand/` | 7 |
| `app/calendar/` | 4 |
| `app/contractors/` | 7 |
| `app/core/dashboards/` | 115 |
| `app/core/dashboards/legacy/` | 28 |
| `app/core/shell/` | 7 |
| `app/crm/` | 17 |
| `app/documents/` | 5 |
| `app/finance/` | 17 |
| `app/healthcare/` | 11 |
| `app/messages/` | 0 (V8 net-new — needs source) |
| `app/real-estate/` | 8 |
| `app/settings/` | 7 |
| `app/sops/` | 4 |
| `app/tasks/` | 4 |
| `app/work/` | 10 |
| **Total** | **~270** |

**Asset rules enforced:**
- PNG/WebP only — confirmed no `.svg` under `public/assets/`.
- No AI-generated vendor logos.
- Vendor logos: 3 official (Google Workspace, Outlook, Slack). Microsoft 365 / Meta / Stripe / QuickBooks / Canva / Figma / Salesforce / Zapier / Twilio / Resend / WhatsApp must render as text-only integration cards until officials are supplied.

---

## 3. Visual Reference Map (per route → asset)

This is a condensed lookup. Full per-file mapping is in `ASSET_MAP_V8.md`.

| Module / route | Primary visual reference |
|---|---|
| `/` (home hero) | `/assets/public/home/landing-hero-run-business-grow-with-clarity.webp` |
| `/pricing` | `/assets/public/pricing/saas-pricing-page-design-mockup.webp` |
| `/about` | `/assets/public/about/workvanta-company-about-us-webpage-design.webp` |
| `/contact` | `/assets/public/contact/sleek-saas-contact-us-page-design.webp` |
| `/solutions`, `/features` | `/assets/public/solutions/workvanta-saas-marketing-page-design.webp` |
| AppShell, sidebar logo | `/assets/brand/workvanta-logo.png`, `/assets/brand/workvanta-favicon.png` |
| Dashboard overview | `/assets/app/core/dashboards/workvanta-dashboard-overview.webp` |
| Command center | `/assets/app/core/dashboards/workvanta-business-command-center-dashboard.webp` |
| Activity log | `/assets/app/core/shell/saas-activity-log-dashboard-design.webp` |
| Notifications center | `/assets/app/core/shell/modern-notification-center-dashboard-ui.webp` |
| CRM dashboard | `/assets/app/crm/saas-crm-dashboard-with-detailed-metrics.webp` |
| Leads | `/assets/app/core/dashboards/leads-management-dashboard-overview.webp` |
| Pipeline | `/assets/app/crm/modern-saas-pipeline-dashboard-interface.webp` |
| Companies | `/assets/app/core/dashboards/companies-dashboard-overview-in-modern-ui.webp` |
| Contacts | `/assets/app/crm/crm-contacts-dashboard-in-modern-design.webp` |
| Clients | `/assets/app/core/dashboards/client-management-dashboard-overview.webp` |
| Tasks | `/assets/app/tasks/modern-saas-task-management-dashboard-ui.webp` |
| Calendar | `/assets/app/calendar/calendar-dashboard-for-work-management.webp` |
| Meetings | `/assets/app/calendar/meeting-management-dashboard-overview.webp` |
| Timesheets | `/assets/app/work/timesheet-management-dashboard-design.webp` |
| Documents | `/assets/app/documents/document-management-dashboard-interface.webp` |
| SOPs | `/assets/app/sops/saas-sops-dashboard-overview.webp` |
| Automations | `/assets/app/automations/saas-automation-dashboard-interface-mockup.webp` |
| Brand Studio | `/assets/app/brand/brand-studio-dashboard-ui-mockup.webp` |
| Creative Studio | `/assets/app/brand/creative-studio-dashboard-interface.webp` |
| Campaigns | `/assets/app/core/dashboards/campaigns-management-dashboard-overview.webp` |
| Billing | `/assets/app/finance/billing-dashboard-for-saas-subscription-management.webp` |
| Invoices | `/assets/app/finance/invoice-and-payment-management-dashboard.webp` |
| Real estate (parent) | `/assets/app/real-estate/saas-real-estate-dashboard-interface.webp` |
| Properties | `/assets/app/real-estate/property-management-dashboard-interface.webp` |
| Tenants/leases | `/assets/app/core/dashboards/tenant-management-dashboard-overview.webp` |
| Contractors / field service | `/assets/app/contractors/field-service-scheduling-dashboard-ui.webp` |
| Work orders | `/assets/app/core/dashboards/work-order-management-dashboard-overview.webp` |
| Healthcare (parent) | `/assets/app/healthcare/workvanta-healthcare-provider-dashboard.webp` |
| Patients | `/assets/app/healthcare/healthcare-clinic-patient-management-dashboard.webp` |
| Appointments | `/assets/app/healthcare/medical-appointment-scheduling-dashboard-interface.webp` |
| Care plans | `/assets/app/healthcare/workvanta-care-plans-dashboard-interface.webp` |
| Healthcare messages | `/assets/app/healthcare/healthcare-messaging-dashboard-interface.webp` |
| Settings | `/assets/app/settings/workspace-settings-dashboard-in-modern-design.webp` |
| Integrations hub | `/assets/integrations/saas-integrations-management-dashboard-ui.webp` |
| Super Admin dashboard | `/assets/app/admin/modern-saas-admin-dashboard-design.webp` |
| Messages (V8 net-new) | **No source image yet** — needs visual or generate text-only |

---

## 4. Architecture Plan

Unchanged from V8 baseline (already implemented in code). Documented here for completeness.

| Layer | Decision | Status |
|---|---|---|
| Frontend | Next.js App Router + React 19 + TS | Done |
| Styling | Tailwind + in-house design system | Done |
| Forms | Server actions + Zod + FormData | Done |
| Tables | In-house `DataTable` primitive | Done |
| Charts | Recharts | Done |
| Backend | Supabase Postgres + Auth + Storage + Realtime | Done |
| SSR | `@supabase/ssr` + `requireWorkspaceContext` | Done |
| Security | RLS + RBAC + service-role server-only | Done |
| Billing | Stripe + CMS-driven pricing tables | Partial — Stripe portal/webhook live; subscription_items + AI add-on checkout = Phase 13 |
| AI | Provider catalog + BYOK + `consume_ai_usage()` + `chatViaWorkspaceProvider()` dispatcher | Foundation done Phase 3; remaining features (creative studio, campaigns, healthcare gate) wire in later |
| Integrations | OAuth callbacks + provider state model | Partial — Google/MS/Slack/Meta wired; Google Workspace child services (Drive/Docs/Calendar/Sheets/Contacts) and Meta WhatsApp Cloud API = Phase 5 |
| Deployment | Vercel + Supabase (linked project pending) | Pending live link — see Risks |

---

## 5. Sitemap

Done = ✅ Implemented and validated · Partial = ⚠️ Partial or shell-only · Missing = ❌ Net-new for V8 · Blocked = ⛔ Blocked on external setup

### Public website
- `/` ✅
- `/features` ❌
- `/solutions` ❌
- `/solutions/[industry]` ❌
- `/pricing` ✅
- `/about` ✅
- `/contact` ✅
- `/blog` ❌
- `/blog/[slug]` ❌
- `/updates` ❌
- `/security` ✅
- `/privacy` ✅
- `/terms` ✅

### Auth
- `/login` ✅
- `/signup` ✅
- `/forgot-password` ❌
- `/reset-password` ❌
- `/verify-email` ❌
- `/invite/[token]` ✅

### Onboarding
- `/onboarding/workplace` ⚠️ (single combined route)
- `/onboarding/company` ⚠️
- `/onboarding/modules` ⚠️
- `/onboarding/team` ⚠️
- `/onboarding/import` ❌
- `/onboarding/connect` ❌
- `/onboarding/plan` ❌
- `/onboarding/complete` ⚠️

### Workspace core
- `/app/[workspace]/dashboard` ✅
- `/app/[workspace]/activity` ⚠️ (rendered inline on dashboard)
- `/app/[workspace]/notifications` ⚠️ (handled by NotificationCenter)
- `/app/[workspace]/command-center` ⚠️ (handled by ⌘K palette)
- `/app/[workspace]/reports` ✅
- `/app/[workspace]/analytics` ⚠️ (rolled into reports)

### CRM
- `/app/[workspace]/crm` ✅
- `/app/[workspace]/crm/leads` ✅ (currently `/leads`)
- `/app/[workspace]/crm/pipeline` ✅ (currently `/pipeline`)
- `/app/[workspace]/crm/deals` ⚠️ (covered by pipeline)
- `/app/[workspace]/crm/companies` ✅ (currently `/companies`)
- `/app/[workspace]/crm/contacts` ✅ (currently `/contacts`)
- `/app/[workspace]/crm/clients` ✅ (currently `/clients`)
- `/app/[workspace]/crm/activities` ❌
- `/app/[workspace]/crm/referrals` ❌

### Tasks & calendar
- `/app/[workspace]/tasks` ✅
- `/app/[workspace]/tasks/my` ✅
- `/app/[workspace]/tasks/all` ✅
- `/app/[workspace]/tasks/[id]` ❌
- `/app/[workspace]/calendar` ✅
- `/app/[workspace]/meetings` ✅
- `/app/[workspace]/timesheets` ✅

### Documents & SOPs
- `/app/[workspace]/documents` ✅
- `/app/[workspace]/sops` ✅
- `/app/[workspace]/sops/builder` ⚠️ (handled by `[id]/edit` indirectly)
- `/app/[workspace]/templates` ❌
- `/app/[workspace]/media-library` ❌
- `/app/[workspace]/approvals` ❌

### Automation & AI
- `/app/[workspace]/automations` ✅
- `/app/[workspace]/automations/history` ⚠️ (filterable in main route)
- `/app/[workspace]/ai` ❌ (AI assistant route — not yet)
- `/app/[workspace]/brand-studio` ✅
- `/app/[workspace]/creative-studio` ✅
- `/app/[workspace]/campaigns` ✅

### Messaging (V8 net-new — Phase 4)
- `/app/[workspace]/messages` ❌
- `/app/[workspace]/messages/inbox` ❌
- `/app/[workspace]/messages/team` ❌
- `/app/[workspace]/messages/clients` ❌
- `/app/[workspace]/messages/leads` ❌
- `/app/[workspace]/messages/email` ❌
- `/app/[workspace]/messages/meta` ❌
- `/app/[workspace]/messages/whatsapp` ❌
- `/app/[workspace]/messages/settings` ❌
- `/app/[workspace]/healthcare/messages` ❌

### Finance (Phase 13)
- `/app/[workspace]/finance/invoices` ❌
- `/app/[workspace]/finance/expenses` ❌
- `/app/[workspace]/finance/payments` ❌
- `/app/[workspace]/finance/payroll` ❌
- `/app/[workspace]/finance/claims` ❌
- `/app/[workspace]/finance/owner-statements` ❌
- `/app/[workspace]/billing` ✅
- `/app/[workspace]/billing/plan` ⚠️
- `/app/[workspace]/billing/usage` ⚠️
- `/app/[workspace]/billing/invoices` ⚠️ (rendered inline)
- `/app/[workspace]/billing/add-ons` ✅ (Phase 3)

### Real Estate (Phase 9)
All ❌ — entire vertical net-new.

### Healthcare (Phase 12)
All ❌ — entire vertical net-new. DB foundation in 0013 includes healthcare-typed messaging + PHI audit trigger.

### Settings
- `/app/[workspace]/settings/profile` ⚠️ (covered by `/profile`)
- `/app/[workspace]/settings/workspace` ⚠️ (covered by `/settings`)
- `/app/[workspace]/settings/team` ✅
- `/app/[workspace]/settings/users-roles` ⚠️ (rolled into `/team`)
- `/app/[workspace]/settings/security` ⚠️ (covered by `/profile/security`)
- `/app/[workspace]/settings/preferences` ❌
- `/app/[workspace]/settings/integrations` ⚠️ (top-level `/integrations`)
- `/app/[workspace]/settings/audit-logs` ⚠️ (admin only — `/admin/audit`)
- `/app/[workspace]/settings/ai-provider` ✅ (Phase 3)

### Super Admin
All 14 admin routes present ✅. Verify each enforces `requireSuperAdmin()` + writes audit_logs — Agent 04 spot-check task.

---

## 6. Database / CMS Entity Plan

After all 15 migrations apply, the schema covers:

### Identity & workspace (0002)
`profiles`, `workspaces`, `workspace_members`, `workspace_invitations`, `business_profiles`

### CRM & pipeline (0003)
`companies`, `contacts`, `clients`, `leads`, `pipelines`, `pipeline_stages`, `deals`

### Productivity (0004)
`tasks`, `calendar_events`, `meetings`, `timesheets`

### Knowledge / brand / creative (0005)
`sops`, `sop_steps`, `sop_instances`, `sop_instance_steps`, `documents`, `brand_profiles`, `brand_assets`, `creative_templates`, `creative_projects`

### Marketing & ops (0006)
`campaigns`, `inbox_threads`, `inbox_messages`, `automation_rules`, `automation_logs`, `integrations`, `integration_connections`, `ai_provider_settings` (legacy — superseded by 0014's BYOK schema), `ai_requests` (legacy — superseded by 0014's `ai_usage_events`), `activity_logs`, `audit_logs`, `subscriptions`, `usage_records`, `billing_invoices`

### Meta Lead Ads (0008)
`meta_page_links`

### Super Admin (0009)
`profiles.is_super_admin` column + `is_super_admin()` function + `seed_super_admin()`

### CMS (0010 + 0012)
`cms_pages`, `cms_sections`, `cms_assets`, `pricing_plans`, `pricing_features`, `ai_addons`, `industry_solutions`, `testimonials`, `faqs`, `legal_pages`, `feature_flags`, `platform_banners`, `platform_updates`

### RBAC + notifications + approvals (0011)
`roles`, `permissions`, `role_permissions`, `notifications`, `approvals`, `log_audit()` helper

### Messaging foundation (0013 — V8 net-new)
`message_channels`, `message_threads`, `thread_participants`, `messages`, `message_attachments`, `read_receipts`, `message_templates`, `delivery_logs`, `webhook_events`, `sync_jobs`, `message_provider_accounts`, `message_assignments`, `message_ai_drafts`, `message_tags`, `message_thread_tags` + PHI audit trigger + Realtime publication

### AI BYOK (0014 — V8 net-new)
`ai_provider_catalog`, `ai_model_catalog`, `workspace_ai_provider_settings`, `ai_provider_connection_tests`, `ai_usage_limits`, `ai_usage_events`, `ai_billing_events`, `ai_feature_model_settings` + `consume_ai_usage()` helper + 8 providers/10 models seeded

### Shared utilities (0015 — V8 net-new)
`saved_views`, `user_table_preferences`, `comments`, `mentions`, `internal_notes`, `import_jobs`, `import_job_rows`, `export_jobs` + default AI limit seed trigger

### Tables still to create (later phases)
- `subscription_items` (Phase 13)
- Real estate: `properties`, `units`, `tenants`, `leases`, `rent_payments`, `transactions`, `showings`, `maintenance_requests`, `commissions`, `owner_statements`
- Contractors: `projects`, `estimates`, `proposals`, `quotes`, `contracts`, `work_orders`, `field_jobs`, `safety_incidents`, `inspections`, `inventory_items`, `purchase_orders`, `purchase_requisitions`, `suppliers`, `vendors`
- Local business: `bookings`, `reviews`, `feedback`, `surveys`, `forms`, `form_fields`, `form_submissions`, `service_requests`, `csat_responses`, `nps_responses`
- Healthcare: `patients`, `providers`, `appointments`, `encounters`, `care_plans`, `lab_results`, `prescriptions`, `clinical_billing`, `caregiver_visits`, `evv_records`

---

## 7. Reusable Component Inventory

### App Shell — done in Phase 1
`AppShell`, `Sidebar`, `MobileSidebar`, `Topbar`, `WorkspaceSwitcher`, `GlobalSearch` (via `CommandPaletteTrigger`), `CommandMenu` (via `CommandPalette`), `NotificationCenter`, `UserMenu`, `QuickCreate` (`QuickCreateButton`), `Breadcrumbs`, `PageHeader`

### Admin Shell — done
`AdminShell`, `AdminSidebar`, `AdminGuard`, `AdminPageHeader`, `AdminForm`

### Dashboard Cards — done
`MetricCard`, `TrendBadge`, `StatusCard`, `InsightCard` (via `InsightPanel`), `SummaryCard` (via `MetricCard`), `UsageCard` (via `AiUsageMeter`)

### Tables — done in Phase 1 + 2
`DataTable`, `FilterBar`, `ColumnToggle`, `PersistentColumnToggle`, `BulkActions`, `Pagination`, `SavedViews`, `RowActions`, `SearchInput`, `DateRangeFilter` (via `FilterBar`), `StatusFilter` (via `FilterBar`), `ExportButton` (via `ExportModal`)

### States — done
`LoadingSkeleton`, `EmptyState`, `ErrorState`, `PermissionDenied` (via `ErrorState`), `SetupRequiredState`, `ComingSoonDisabledState` (use sparingly per V8)

### Forms — done
`FormLayout` (via `FormField`), `FieldGroup`, `FormSection`, `FileUpload`, `ImagePicker`, `DatePicker`, `DateRangePicker`, `RichTextEditor` (not yet — defer until needed), `ValidationSummary`, `SubmitBar` (via `SubmitButton`), `FormError` (via inline)

### Modals & Drawers — Phase 2/3 partial
Built: `CreateModal` (per-module create drawers), `EditDrawer` (per-module), `DetailDrawer` (per-module), `ConfirmDialog` (delete + cancel), `ImportWizard`, `ExportModal`, `AiLimitReachedModal`

Pending (per V8): `ShareModal`, `AssignModal`, `BulkActionModal`, `FilterSavedViewModal` (handled by SavedViews popover), `IntegrationConnectModal`, `BillingUpgradeModal`, `AIAddonPurchaseModal`, `PublishConfirmModal`

### Charts — done
`DonutChart`, `LineChart`, `BarChart`, `FunnelChart` (via Recharts), `ProgressRing` (via `AiUsageMeter`), `UsageChart`, `ChartLegend`, `ChartEmptyState`

### CMS Blocks — partial
Built: hero, feature grid, FAQ, pricing table (in admin)
Pending: `IndustryCardsBlock`, `LogoCloudBlock`, `UpdateCardBlock`, `StatsBlock`, `ContactFormBlock`, `TestimonialGridBlock` (have admin CRUD, no public render)

### AI — Phase 3
`AiUsageMeter`, `AiLimitReachedModal`, `AiProviderConfigPanel`, `AiProviderSelector` (rendered via panel), `AiModelSelector` (rendered via panel)

### Messaging — Phase 4 (net-new)
`SharedInboxShell`, `MessageThreadList`, `MessageThreadItem`, `MessageComposer`, `MessageBubble`, `MessageChannelBadge`, `MessageStatusBadge`, `MessageAssignmentPanel`, `MessageContactPanel`, `MessageAIDraftPanel`, `MessageTemplatePicker`, `MessageAttachmentUploader`, `MessageSearchFilter`, `ConversationTimeline`, `InternalNoteBox`, `MessageDeliveryStatus`, `ProviderConnectionState`

---

## 8. Modal / Drawer Inventory

Existing + pending by module. The full per-module breakdown is in V8 detailed markdown §8.

### Done
QuickCreateModal, NotificationPreferencesModal, ExportReportModal, SavedViewModal (popover), CommandPalette, DateFilterModal (covered by `FilterBar`), CreateLeadModal, CreateDealModal, CreateCompanyModal, CreateContactModal, CreateTaskModal, AdminConfirm/Edit drawers per CMS table, ImportWizard, ExportModal, ConfirmDialog (delete), AiLimitReachedModal, IntegrationConnectModal (per-provider button)

### Pending — Phase 4 (Messaging)
NewMessageModal, MessageThreadDetailDrawer, AssignConversationModal, AddInternalNoteModal, InsertTemplateModal, AIDraftReplyModal, ConnectChannelModal, ArchiveConversationConfirm, DeleteMessageConfirm, MessageAttachmentPreviewModal, MessageTemplateEditorDrawer, SendSecureMessageModal, PHIAccessConfirmModal

### Pending — Phase 5 (Integrations deep)
ConnectGoogleWorkspaceModal, GoogleAccountSelectModal, GoogleScopeReviewModal, GoogleServiceSettingsDrawer, GoogleSyncHistoryDrawer, DisconnectGoogleConfirmModal, ReconnectGoogleModal, ConnectMicrosoftModal, MicrosoftScopeReviewModal, OneDrivePickerModal, ConnectMetaBusinessModal, SelectFacebookPageModal, SelectInstagramAccountModal, SelectWhatsAppAccountModal, WhatsAppTemplateEditorDrawer, MetaWebhookSetupDrawer, GoogleDrivePickerModal, AttachDriveFileModal, CreateGoogleDocModal, ExportToGoogleDocModal, CalendarSyncSettingsDrawer, GoogleSheetsImportModal, ColumnMappingModal (have for ImportWizard generically), ImportGoogleContactsModal, GoogleContactMappingModal, DuplicateContactMergeModal

### Pending — Phase 6 (Onboarding)
InviteMemberModal (exists in Sprint 3 invite), ImportMappingModal, IntegrationConnectModal, PlanConfirmModal, OtherWorkplaceModal

### Pending — Phase 8+ (CRM finishing)
ConvertLeadModal, MergeDuplicatesModal, EditLeadDrawer, ChangeStageModal, AssignOwnerModal, LeadDetailDrawer, DealDetailDrawer, ImportContactsWizard (covered by generic), ExportCRMModal (covered by generic), ClientOnboardingModal

### Pending — Phase 9 (Tasks)
RecurringTaskModal, MeetingNotesModal, EditEventDrawer, CreateTimeEntryModal, TimesheetSubmitModal, TimesheetApproveRejectModal, ExportTimesheetModal

### Pending — Phase 10 (Docs/SOPs)
SOPBuilderModal, SOPAssignmentModal, ApproveRejectModal, FileVersionDrawer, FileShareModal, GoogleDocLinkModal, ExternalFilePreviewModal

### Pending — Phase 13 (Finance)
CreateInvoiceModal, RecordPaymentModal, RecurringInvoiceDrawer, CreditNoteModal, ExpenseDrawer, AddOnPurchaseModal (have card UX; promote to modal in checkout flow)

### Pending — Phase 9–12 (Verticals)
Per vertical — see V8 detailed markdown §8.13–8.17. Total ~80 vertical modals across Real Estate / Contractors / Local Business / Healthcare.

---

## 9. Page Completion Matrix

Format: `route — required components — modals — tables — server actions — permissions — completion state`. Captured in the sitemap (§5) with ✅/⚠️/❌. Full matrix-per-page is in the V8 detailed markdown §8 (~50 sub-sections). Not duplicated here to save tokens — refer there when implementing each phase.

**Headline numbers:**
- Pages in V8 spec: ~140
- Currently ✅ Done: ~50
- Currently ⚠️ Partial: ~12
- Currently ❌ Net-new: ~78

---

## 10. Feature Gap Report (ranked by phase, for next agents)

### High-confidence done — no action needed
- Foundation (Phase 1): DB migrations 0001–0015, asset reorg, env config, SSR scaffolding.
- Shared utilities (Phase 2): CommandPalette, SavedViews, ImportWizard, ExportModal, PersistentColumnToggle.
- AI BYOK foundation (Phase 3): encryption, dispatcher, provider settings UI, usage meter, limit modal, BYOK-aware brand scanner.

### Next phase — Phase 4 Messaging (BIGGEST V8 net-new)
- `/messages/*` shell with sub-routes per channel type.
- Thread list, composer, AI draft panel, healthcare PHI banner.
- Internal messaging works end-to-end via DB; external channel UI shows real provider state (not_connected/needs_config/etc.) until OAuth wired in Phase 5.
- `/inbox` → `/messages` redirect.
- Sidebar nav update.
- Webhook idempotency endpoints (skeleton — provider-specific receivers in Phase 5).

### Phase 5 — Integrations deep-dive
- Google Workspace parent + 7 children (Gmail, Drive, Docs, Calendar, Sheets, Meet, Contacts).
- Microsoft 365 parent + 4 children (Outlook, Calendar, OneDrive, Teams-ready).
- Meta Business parent + 4 children (Pages, Messenger, Instagram DM, WhatsApp Cloud API).
- Token refresh background job (Vercel cron or Supabase Edge Function).
- Per-provider webhook receivers with idempotency.

### Phase 6 — Onboarding stepper
- Split `/onboarding` into 8 routes (workplace/company/modules/team/import/connect/plan/complete).
- Add `/forgot-password`, `/reset-password`, `/verify-email`.
- `OtherWorkplaceModal` for custom labels.
- Persist progress to `onboarding_steps` table (table needed — schema in 0002 already includes some).

### Phase 7 — Public marketing completion
- `/features`, `/solutions`, `/solutions/[industry]`, `/blog`, `/blog/[slug]`, `/updates`.
- All CMS-powered via existing `cms_pages` + `cms_sections`.
- Render the seeded industry pages (real_estate, contractor, local_business, healthcare, home_care, other).

### Phase 8 — Module finishing
- Agent 04: spot-check every `/admin/*` enforces `requireSuperAdmin()` + audit log writes.
- Agent 08: `/crm/activities`, `/crm/referrals`, activity timeline + comments + mentions + files + messaging linkage on CRM records.
- Agent 09: `/tasks/[id]` detail, recurring tasks, timezone handling.
- Agent 10: `/templates`, `/media-library`, `/approvals`, external-file refs (Drive/OneDrive links).

### Phase 9–12 — Verticals (split into 4 separate phases)
- Phase 9: Real Estate.
- Phase 10: Contractors / Field Service.
- Phase 11: Local Business.
- Phase 12: Healthcare / Home Care (gates PHI features at dispatch via the `phi_ai_allowed` flag this phase adds).

### Phase 13 — Finance
- `/finance/{invoices,expenses,payments,payroll,claims,owner-statements}` routes.
- `subscription_items` table + Stripe usage-record sync.
- AI add-on purchase flow → `ai_billing_events` link.
- Wire BYOK Stripe checkout to actual checkout sessions.

### Phase 14 — QA + Security + Deployment
- Automated RLS boundary tests (every workspace_id leak is P0).
- Webhook idempotency tests.
- Stripe webhook signature tests.
- Super Admin access tests.
- Accessibility audit (axe / pa11y).
- Environment-var deployment checklist.

---

## 11. Implementation Phases

Phases are renumbered to match the V8.1 individual-agents order, keeping work already shipped as "Phase 0–3 done":

| Phase | Agent | Status |
|---|---|---|
| 0 | Audit + plan (this doc) | **In progress (this turn)** |
| 1 | Agent 02 supplement (DB) | ✅ Done |
| 1b | Agent 03 supplement (Assets) | ✅ Done |
| 2 | Agent 07 supplement (Shared utilities) | ✅ Done |
| 3 | Agent 13 (AI BYOK foundation) | ✅ Done |
| 3b | Agent 13 (BYOK dispatcher + brand scanner migration) | ✅ Done |
| 4 | Agent 11 (Messaging shell) | ⏭ Next |
| 5 | Agent 12 (Integrations deep-dive) | Pending |
| 6 | Agent 06 (Onboarding stepper) | Pending |
| 7 | Agent 05 (Public site completion) | Pending |
| 8 | Agent 04 + 08 + 09 + 10 (Finishing) | Pending |
| 9–12 | Agent 15 (Verticals, 4 runs) | Pending |
| 13 | Agent 14 (Finance) | Pending |
| 14 | Agent 16 (QA + security + deploy) | Pending |

---

## 12. Risks and External Setup Requirements

### Active blockers
1. **Supabase project not fully linked.** Migrations are currently being applied manually via SQL editor. Recommend `supabase link --project-ref daffuoiukonhbkhqvytf && supabase db push` to apply all 15 in one shot.
2. **`WORKSPACE_AI_KEY_ENC` env var not set.** Required for BYOK to work end-to-end. Phase 3 page surfaces a banner with the exact command (`openssl rand -base64 32`). Until set, the Connect button is disabled for non-platform AI providers.
3. **No live OAuth apps for Google Workspace child services.** Existing Google OAuth client works for basic auth but does not have scopes for Drive, Docs, Calendar, Sheets, Contacts individually. Phase 5 will request additional scopes per child service.
4. **No Meta Business app verified for WhatsApp.** Meta app exists for Lead Ads (Sprint 4); WhatsApp Business Cloud API requires a separate verified app + phone number + business verification.
5. **No HIPAA BAA in place.** PHI features are blocked at dispatch by default. Will remain blocked until workspace explicitly opts in AND BAA documentation is referenced.

### Vendor logo usage
- Only 3 official PNG/WebP vendor logos confirmed (Google Workspace, Outlook, Slack).
- All other integrations must render as **text-only cards** until officials are supplied. Do not AI-generate, trace, or imitate.

### Healthcare / PHI limitations
- PHI features (Healthcare AI Pack) require Enterprise plan, BAA, AND explicit workspace opt-in via `phi_ai_allowed` flag (Phase 12 adds the flag + UI).
- All PHI access automatically audited via the `audit_healthcare_message` trigger in 0013.
- Do not enable healthcare AI without contract docs in hand.

### Cost / token budget for next phases
| Phase | Estimated agent runs | Approximate output size |
|---|---|---|
| 4 (Messaging) | 1–2 | ~1500 LOC TSX + ~300 LOC server actions |
| 5 (Integrations deep-dive) | 2–3 | ~1200 LOC per parent integration |
| 6 (Onboarding) | 1 | ~600 LOC |
| 7 (Public) | 1 | ~500 LOC |
| 8 (Finishing) | 2 | ~600 LOC |
| 9–12 (Verticals) | 4 (one each) | ~1500 LOC per vertical |
| 13 (Finance) | 1–2 | ~1000 LOC |
| 14 (QA) | 1 | ~600 LOC tests |

Total remaining: ~12 implementation turns + 1 QA turn. Plan for ~14–16 productive turns to complete V8.

---

## 13. What I Need From You Before Phase 4

Pick which of these you want to land FIRST, before Phase 4 messaging starts. Each is independent and small.

**Required for Phase 4 to actually work in a browser:**
1. **Apply migrations 0001–0015 to a live Supabase project** (so `message_threads`, `messages`, etc. exist).
   - One-shot path: `supabase link --project-ref daffuoiukonhbkhqvytf && supabase db push`
   - Manual path: paste each `supabase/migrations/00XX_*.sql` in order in the SQL editor.

**Required for the rest of Phase 3 (BYOK) to function end-to-end (otherwise BYOK is UI-only):**
2. **Set `WORKSPACE_AI_KEY_ENC` in `.env.local`:**
   ```bash
   echo "WORKSPACE_AI_KEY_ENC=$(openssl rand -base64 32)" >> .env.local
   ```

**Optional but unlocks Phase 5 work:**
3. **Confirm Google Workspace OAuth scope plan:** want one combined consent (read/write across Drive, Docs, Calendar, Sheets, Contacts, Gmail) or split per service? V8 recommends one combined for first connect, then per-service toggles.

4. **Confirm Meta WhatsApp Cloud API path:** want me to scaffold the route + DB integration assuming you'll supply a verified BSP-style WhatsApp Business Account number later? Or skip WhatsApp child until you have the verified app/phone in hand?

**Optional but accelerates Phase 7 (Public site):**
5. **Send blog post sample content** (1–2 markdown posts) so I can wire `/blog` with at least one real CMS row to render.

---

## Stop here. Awaiting approval to start Phase 4.

Per the V8.1 strategic skill: this document IS Phase 0. No code changes happen in this turn. When you say "approved, start Phase 4", I run Agent 11 (Messaging) only.
