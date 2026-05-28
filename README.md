# WorkVanta

The premium business command center for service businesses — built with
Next.js 15 App Router, Supabase SSR, and PostgreSQL with Row Level Security.

> 📄 See `IMPLEMENTATION_REPORT.md` and `AUDIT_REPORT.md` for the full build
> summary and QA audit.

## Stack

- **Next.js 15** App Router · React Server Components · Server Actions
- **TypeScript** strict mode
- **Tailwind CSS** with brand tokens
- **Supabase** Auth + PostgreSQL + Storage + Row Level Security
- **Zod** validation · **Lucide** icons · **Recharts** charts

## Local development

```bash
# 1. Install
npm install --legacy-peer-deps

# 2. Create env file
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY (real values from a Supabase project)

# 3. Apply database migrations
# Either via Supabase CLI:
supabase link --project-ref <ref>
supabase db push
# …or paste each file from supabase/migrations/ into the SQL editor in order

# 4. Run the dev server
npm run dev
```

Without Supabase env vars, every `/app/*` route redirects to
`/setup-required` — there is no silent fallback.

## Validation

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run build       # Next.js production build
```

All four currently pass clean.

## Architecture

```
src/
  app/
    (marketing)/        public marketing routes
    (auth)/             login + signup pages
    app/                protected workspace tree
      layout.tsx        session-only check (allows onboarding)
      onboarding/       workspace creation (no AppShell)
      (workspace)/      requires workspace context, wraps in AppShell
        page.tsx        dashboard
        crm/            CRM hub
        leads/          leads list
        pipeline/       Kanban deal board
        companies/      companies list
        clients/        clients list
        tasks/          all tasks
        calendar/       month grid
        meetings/       meetings list
        timesheets/     weekly timesheet
        sops/           SOPs list
        documents/      document library
        brand-studio/   brand profile + assets
        creative-studio/ creative projects
        campaigns/      campaign list
        inbox/          unified inbox
        automations/    automation rules
        reports/        reports overview
        integrations/   integration catalog
        billing/        plan + invoices
        profile/        user profile
        settings/       workspace settings
        security/       security overview
    auth/callback       OAuth code exchange route handler
    auth/signout        sign-out route handler
    api/                health, profile, workspace POST handlers
    setup-required      shown when Supabase env vars missing
  components/
    app-shell/          Sidebar + Topbar + AppShell
    ui/                 design system primitives
  lib/
    env.ts              configured-flag helpers
    utils.ts            cn(), formatters
    supabase/           server, browser, admin, middleware clients
    workspace-context.ts SSR helper for protected routes
    services/           workspace-scoped data services
  middleware.ts         Supabase session refresh + route guards
supabase/
  migrations/           7 SQL migrations · 38 tables · full RLS
public/
  assets/workvanta/     brand assets + dashboard references
```

## Non-negotiable principles

- No fake data
- No fake fallback functions
- No fake integrations / OAuth
- No fake AI responses
- No fake Stripe billing
- No dead buttons
- No fake build success

When something is not configured, the UI shows an honest banner:
`Requires setup`, `Not connected`, `Storage not configured`,
`Stripe not configured`, `AI provider not connected`.
