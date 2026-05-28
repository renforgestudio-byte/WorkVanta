# WorkVanta Claude Master Implementation Prompt V2

Act as a senior software architect, senior full-stack engineer, DevOps engineer, QA lead, UI/UX designer, database architect, SaaS product strategist, security engineer, and product owner.

You are refactoring **WorkVanta**, an existing premium multi-tenant SaaS business command center for real estate, contractors/field service, local businesses, healthcare clinics, home care/nurses, and other professional service teams.

## Critical Workflow

Use Claude Pro strategically. Do not rewrite unnecessary files. First audit, then plan, then implement in phases.

Before coding, produce:
1. Repo/file audit
2. Current route/component map
3. Missing UI and missing feature list
4. Static/fake data audit
5. Database and RLS plan
6. Sitemap
7. UI/UX structure
8. Implementation phases

## Non-Negotiable Rules

- Use **Next.js App Router** and **server-side rendering** for authenticated workspace pages.
- Use **Supabase SSR Auth**, PostgreSQL, migrations, RLS, Storage, and audit logs.
- No fake APIs, fake OAuth, fake sync, fake data, fake success states, fake functions, or hidden production mocks.
- Every dashboard metric must come from database queries, aggregation views, or controlled dev seed data only.
- Every tenant table must include `workspace_id` and RLS policies.
- Every CMS-editable marketing item must be editable from Super Admin.
- Public website content, pricing, updates, FAQs, testimonials, footer, and CTA banners must come from CMS tables.
- AI features must be paid add-ons controlled by feature flags and usage metering.
- Super Admin must be a separate UI accessible by **only one platform owner account**.
- Vendor integration logos must be official PNG assets from vendor media kits or official brand pages. Do not AI-redraw vendor logos.
- If credentials or external approvals are missing, document what is missing and build safe Not Connected states.

## Required Architecture

Use this structure unless the current repo strongly requires a safer adaptation:

```txt
/app
  /(public)
  /(auth)
  /(onboarding)
  /(workspace)/[workspaceSlug]
  /(super-admin)
/components
  app-shell/
  dashboard-cards/
  data-table/
  charts/
  forms/
  modals/
  marketing/
  cms-sections/
  integration-cards/
  vertical-modules/
/lib
  supabase/
  auth/
  rbac/
  cms/
  billing/
  integrations/
  analytics/
  validators/
/db
  migrations/
  seed/
  policies/
  views/
  functions/
/public/assets
  brand/
  public-site/
  dashboard-pages/
  integrations/
  verticals/
/docs
  architecture/
  sitemap/
  wireframes/
  qa/
  deployment/
/tests
  unit/
  integration/
  e2e/
  rls/
  fixtures/
```

## Workspace Verticals

Build onboarding with vertical matching:

- Real Estate
- Contractors / Field Service
- Local Business
- Healthcare Clinic
- Home Care / Nurses
- Other / Custom

If no vertical matches, create an **Other Business** workspace with baseline modules: dashboard, CRM, tasks, calendar, documents, invoices, forms, automations, integrations, custom fields, settings.

## Updated Pricing

Make pricing premium and CMS-editable:

- Starter: **$49/mo**
- Professional: **$149/mo**
- Business: **$349/mo**
- Scale: **$799/mo**
- Enterprise: **Custom from $1,500/mo**

AI add-ons:

- AI Copilot: **$79/mo per workspace + usage**
- AI Automation Studio: **$149/mo per workspace + usage**
- Brand Studio AI: **$99/mo per workspace + creative credits**
- AI Voice Receptionist: **$199/mo + minutes**
- Healthcare AI Guarded Mode: **$249/mo + usage**
- Extra AI credits: usage-based

## Super Admin Requirements

Create a dedicated `/super-admin` route group with its own layout and UI.

Access rules:

- Only one platform owner account can access it.
- Use `SUPER_ADMIN_EMAIL` or a `platform_owner` table with a unique single-owner constraint.
- Do not expose Super Admin signup publicly.
- Every Super Admin action must be audited.

Super Admin modules:

- Platform dashboard
- CMS page manager
- Pricing manager
- Add-on manager
- Public website content editor
- Product updates / news manager
- Tenant/workspace overview
- Integration provider registry
- Vendor logo/asset manager
- Security/compliance settings
- System health
- Audit logs

## Implementation Phases

1. **Phase 0 - Audit**: Inventory current repo, assets, routes, missing UI, static data, dead features.
2. **Phase 1 - Architecture**: Sitemap, DB schema, RLS, CMS, Super Admin, layouts, module map.
3. **Phase 2 - Design System**: WorkVanta tokens, app shell, dashboard templates, tables, charts, empty states.
4. **Phase 3 - Auth/DB/RLS**: Supabase SSR, workspaces, RBAC, RLS tests, audit events.
5. **Phase 4 - Public CMS**: Homepage, pricing, contact, solutions, about, updates from CMS.
6. **Phase 5 - Core Workspace**: Dashboard, CRM, tasks, calendar, documents, integrations, settings.
7. **Phase 6 - Vertical Modules**: Real estate, contractor, healthcare, local business, home care, custom.
8. **Phase 7 - AI Add-ons**: Feature flags, usage credits, assistant history, automation logs.
9. **Phase 8 - Super Admin**: Single-owner CMS and platform management.
10. **Phase 9 - QA/Deploy**: lint, typecheck, tests, build, RLS tests, e2e, accessibility, deployment checklist.

## Final Response Required From Claude

Return:

- Audit summary
- Implementation plan
- Files changed
- Database migrations created
- Tests run and results
- Known limitations
- Required external credentials
- Next safe steps
