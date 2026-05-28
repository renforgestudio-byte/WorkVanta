# WorkVanta V8 — Asset Folder Map

Generated 2026-05-27 during Phase 1b (Agent 03 supplement).
Source of truth for `public/assets/` after V8 reorg. Use this when wiring images into pages.

## High-level layout

```
public/assets/
├── brand/                    # WorkVanta logos, favicon, brand identity
├── public/
│   ├── home/                 # /  (landing + homepage references)
│   ├── pricing/              # /pricing
│   ├── about/                # /about
│   ├── contact/              # /contact
│   ├── solutions/            # /solutions, /solutions/[industry], /features
│   └── blog/                 # /blog, /blog/[slug]  (empty — pending source)
├── app/
│   ├── core/
│   │   ├── shell/            # AppShell, sidebar, topbar, notifications, activity, help
│   │   ├── dashboards/       # Cross-module dashboard refs (115 images)
│   │   └── dashboards/legacy # Pre-V8 reference dashboards (kept for compatibility)
│   ├── crm/                  # /crm/*
│   ├── messages/             # /messages/*  (V8 net-new — no source images yet)
│   ├── tasks/                # /tasks/*
│   ├── calendar/             # /calendar, /meetings
│   ├── work/                 # /timesheets, team workload, recruitment
│   ├── documents/            # /documents
│   ├── sops/                 # /sops, /sops/builder, /templates
│   ├── automations/          # /automations, /automations/history
│   ├── campaigns/            # /campaigns
│   ├── brand/                # /brand-studio, /creative-studio, AI assistant
│   ├── finance/              # /billing, /finance/*
│   ├── real-estate/          # /properties, /properties/*
│   ├── contractors/          # /work-orders, field service, safety, inventory, POs
│   ├── healthcare/           # /healthcare/*
│   ├── settings/             # /settings/*
│   └── admin/                # /admin/*
└── integrations/
    ├── logos/                # Vendor logos (Google Workspace, Outlook, Slack)
    └── (top-level refs)      # Generic integration management UI references
```

## Source folder → target folder mapping

| Source (numbered) | → Primary target | Subdivision rule |
|---|---|---|
| `00-brand/` | `assets/brand/` + `assets/integrations/logos/` | WorkVanta brand → `/brand/`; vendor logos (google-workspace, outlook, slack) → `/integrations/logos/` |
| `01-public-site/` | `assets/public/{home,pricing,about,contact,solutions}/` | By filename: landing/homepage → `/home/`, pricing-page → `/pricing/`, about → `/about/`, contact → `/contact/`, marketing-page → `/solutions/` |
| `02-app-shell/` | `assets/app/core/shell/` | All 7 files |
| `03-core-dashboard/` | `assets/app/core/dashboards/` | All 115 files (covers cross-module references) |
| `04-crm-sales/` | `assets/app/crm/` | All 17 files |
| `05-work-management/` | split | `*task*` → `/tasks/`, `*calendar*`/`*meeting*` → `/calendar/`, rest → `/work/` |
| `06-documents-sops/` | split | `*sop*`/`*workflow-templates*` → `/sops/`, rest → `/documents/` |
| `07-automation-ai-brand/` | split | `*automation*`/`*workflow-builder*` → `/automations/`, `*ai*` → `/core/`, rest → `/brand/` |
| `08-finance-billing/` | `assets/app/finance/` | All 17 files |
| `09-real-estate/` | `assets/app/real-estate/` | All 8 files |
| `10-field-service/` | `assets/app/contractors/` | All 7 files |
| `11-healthcare/` | `assets/app/healthcare/` | All 11 files |
| `12-settings-integrations/` | split | `google-workspace-integration*` → `/integrations/logos/`, `*integration*` → `/integrations/`, rest → `/settings/` |
| `13-super-admin/` | `assets/app/admin/` | All 3 files |
| `(workvanta/brand)` legacy | `assets/brand/` | `workvanta-logo.png`, `workvanta-favicon.png` |
| `(workvanta/landing)` legacy | `assets/public/home/` | 4 landing-hero variants |
| `(workvanta/dashboard-references)` legacy | `assets/app/core/dashboards/legacy/` | 28 pre-V8 reference dashboards |

## Final asset counts

```
brand                     5 files
integrations              2 files (top-level)
integrations/logos        4 files
public/about              1
public/contact            1
public/home               6 (incl. 4 legacy landing variants)
public/pricing            1
public/solutions          1
public/blog               0  (V8 placeholder — needs source)
app/admin                 3
app/automations           3
app/brand                 7
app/calendar              4
app/contractors           7
app/core                  1
app/core/dashboards     115
app/core/dashboards/legacy/*  28 (across subfolders)
app/core/shell            7
app/crm                  17
app/documents             5
app/finance              17
app/healthcare           11
app/messages              0  (V8 net-new — needs source)
app/real-estate           8
app/settings              7
app/sops                  4
app/tasks                 4
app/work                 10
```

Total reorganized: ~270 image files.

## Reference selection guide

When a page needs a "primary reference" image (as documented in V8 doc §7 and CSV manifest), use the closest-match WebP from the table below.

| Page / module | Asset path |
|---|---|
| `/` (home hero secondary) | `/assets/public/home/landing-hero-run-business-grow-with-clarity.webp` |
| `/pricing` reference | `/assets/public/pricing/saas-pricing-page-design-mockup.webp` |
| `/about` reference | `/assets/public/about/workvanta-company-about-us-webpage-design.webp` |
| `/contact` reference | `/assets/public/contact/sleek-saas-contact-us-page-design.webp` |
| `/solutions`, `/features` | `/assets/public/solutions/workvanta-saas-marketing-page-design.webp` |
| App sidebar/favicon | `/assets/brand/workvanta-favicon.png` |
| App logo | `/assets/brand/workvanta-logo.png` |
| Dashboard overview | `/assets/app/core/dashboards/workvanta-dashboard-overview.webp` |
| Command center | `/assets/app/core/dashboards/workvanta-business-command-center-dashboard.webp` |
| Activity dashboard | `/assets/app/core/shell/saas-activity-log-dashboard-design.webp` |
| Notifications | `/assets/app/core/shell/modern-notification-center-dashboard-ui.webp` |
| CRM dashboard | `/assets/app/crm/saas-crm-dashboard-with-detailed-metrics.webp` |
| Leads | `/assets/app/core/dashboards/leads-management-dashboard-overview.webp` |
| Pipeline | `/assets/app/crm/modern-saas-pipeline-dashboard-interface.webp` |
| Tasks | `/assets/app/tasks/modern-saas-task-management-dashboard-ui.webp` |
| Calendar | `/assets/app/calendar/calendar-dashboard-for-work-management.webp` |
| Documents | `/assets/app/documents/document-management-dashboard-interface.webp` |
| SOPs | `/assets/app/sops/saas-sops-dashboard-overview.webp` |
| Automations | `/assets/app/automations/saas-automation-dashboard-interface-mockup.webp` |
| Brand studio | `/assets/app/brand/brand-studio-dashboard-ui-mockup.webp` |
| Creative studio | `/assets/app/brand/creative-studio-dashboard-interface.webp` |
| Campaigns | `/assets/app/core/dashboards/campaigns-management-dashboard-overview.webp` |
| Billing | `/assets/app/finance/billing-dashboard-for-saas-subscription-management.webp` |
| Invoices | `/assets/app/finance/invoice-and-payment-management-dashboard.webp` |
| Real estate dashboard | `/assets/app/real-estate/saas-real-estate-dashboard-interface.webp` |
| Properties | `/assets/app/real-estate/property-management-dashboard-interface.webp` |
| Contractors / field service | `/assets/app/contractors/field-service-scheduling-dashboard-ui.webp` |
| Healthcare dashboard | `/assets/app/healthcare/workvanta-healthcare-provider-dashboard.webp` |
| Patients | `/assets/app/healthcare/healthcare-clinic-patient-management-dashboard.webp` |
| Settings | `/assets/app/settings/workspace-settings-dashboard-in-modern-design.webp` |
| Super Admin dashboard | `/assets/app/admin/modern-saas-admin-dashboard-design.webp` |
| Integration hub | `/assets/integrations/saas-integrations-management-dashboard-ui.webp` |
| Google Workspace logo | `/assets/integrations/logos/google-workspace-logo-on-transparent-background.webp` |
| Slack logo | `/assets/integrations/logos/slack-logo-on-transparent-background.webp` |
| Outlook logo | `/assets/integrations/logos/outlook-logo-on-transparent-background.webp` |

For complete file-by-file mapping see V8 manifest CSV at `docs/v8/source-manifests/asset_manifest_png_webp_only.csv` (relocated from `/public/` during Phase 1b).

## V8 net-new categories with no source images yet

These folders are created and empty — needs visual generation or user-provided assets before the corresponding V8 features ship:

- `app/messages/` — Multi-channel inbox shell, healthcare secure messages
- `public/blog/` — Blog index, blog post layouts

See V8 manifest CSV rows marked `needs-visual-or-generate` for the full list.

## Vendor logo rules (reminder)

- PNG/WebP only. No SVG.
- No AI-generated vendor logos.
- Sources must be from official vendor brand kits OR user-approved files.
- When official PNG/WebP is missing for a vendor, use a **text-only integration card** until provided. Do NOT trace or imitate.
- Current confirmed vendor logos: Google Workspace, Outlook, Slack (in `integrations/logos/`). All others still need official assets.
