# WorkVanta visual asset manifest (V9 + Phase 2 SVG policy update)

Source of truth: `~/Downloads/workvanta-v9-uiux-magic-updated-docs-package/WorkVanta visual asset manifest CSV.csv`

## Asset format policy

| Format | Allowed where | Notes |
|---|---|---|
| **PNG / WebP** | Anywhere | Required for: WorkVanta visual references, marketing imagery, hero media, vendor logos when official PNG/WebP exists |
| **SVG** | Only under strict rules (see below) | Required folders + manifest entry + sanitization |
| **JPG / JPEG** | Backward-compat only | Existing legacy refs — prefer WebP for new assets |

## SVG rules (Phase 2 update)

SVG is allowed for:

- Custom WorkVanta UI icons
- Internal CMS icons
- Admin sidebar icons
- Simple decorative interface icons
- **Official vendor SVG logos**, only if provided by the user or sourced from the vendor's official brand kit

SVG is **not** allowed for:

- Manually recreated vendor logos
- Traced vendor logos
- AI-generated vendor logos
- Random unofficial brand SVGs
- SVGs containing `<script>`, `<foreignObject>`, external references, `on*=` event handlers, embedded tracking, or unsafe `data:` URIs

### Required folders for SVG

```
public/assets/icons/admin/              custom WorkVanta admin UI icons
public/assets/icons/cms/                custom WorkVanta CMS icons
public/assets/icons/features/           custom feature illustrations
public/assets/integrations/logos/svg-approved/   official vendor SVGs only
public/assets/brand/svg-approved/        WorkVanta brand SVGs (logo wordmark, etc.)
```

### Sanitization requirements

- Every SVG that reaches the platform via a user-driven upload **must** pass through `src/lib/cms/svg-sanitize.ts` server-side before storage or rendering.
- SVGs that ship in `/public/assets/**/svg-approved/` are considered pre-vetted by the maintainer who placed them there — record the source in the manifest below.
- Never render SVG markup via `dangerouslySetInnerHTML`. Prefer one of: ship the file in `/public/`, import as a React component, or use `<img src="…">`.

## Asset manifest (CSV) columns

For every asset under `public/assets/`, the manifest tracks:

| Column | Type | Example |
|---|---|---|
| `original_file_name` | string | `Google_Workspace_logo_(2020).svg` |
| `new_file_name` | string | `google-workspace-logo.svg` |
| `folder` | path | `integrations/logos/svg-approved` |
| `format` | enum | `png` / `webp` / `svg` / `jpg` |
| `asset_type` | enum | `brand` / `icon` / `vendor_logo` / `ui_reference` / `decorative` |
| `page_or_module_usage` | string | `/app/settings/integrations/google-workspace` |
| `source` | enum | `user_provided` / `official_brand_kit` / `generated_custom_icon` |
| `safe_to_use` | enum | `yes` / `no` / `needs_review` |
| `license_notes` | string | "Apache 2.0 brand kit — non-commercial use restrictions in §3" |
| `status` | enum | `used` / `reference_only` / `unused` |
| `notes` | string | "Replaced 2025-05 — older variant in /archive" |

**SVG default classification:**
- Vendor logo SVG → `source = official_brand_kit OR user_provided`, `safe_to_use = needs_review` until license + provenance verified.
- Custom WorkVanta UI icon SVG → `source = generated_custom_icon`, `safe_to_use = yes`.

The CSV row at `_manifest/asset_manifest.csv` is the legacy source. Phase 4/7 should regenerate it in the new column shape before shipping new SVG assets.

## Folder map

| Folder | Used by | V9 manifest category |
|---|---|---|
| `brand/` | Marketing layout, sidebar logo, favicon, brand guidelines | 00 Brand |
| `brand/svg-approved/` | WorkVanta SVG logo wordmark + favicon SVG | 00 Brand (new) |
| `public/home/`, `public/about/`, `public/contact/`, `public/pricing/`, `public/blog/`, `public/solutions/` | `/`, `/about`, `/contact`, `/pricing`, `/blog`, `/solutions/*` | 01 Public Site |
| `app/core/` | `/app` dashboard, command center, activity, notifications, reports, analytics | 03 Core Dashboard |
| `app/crm/` | `/app/crm`, `/leads`, `/pipeline`, `/deals`, `/companies`, `/contacts`, `/clients` | 04 CRM Sales |
| `app/work/`, `app/tasks/`, `app/calendar/` | `/app/tasks*`, `/calendar`, `/meetings`, `/timesheets*`, `/approvals` | 05 Work Management |
| `app/documents/`, `app/sops/` | `/app/documents`, `/sops*`, `/templates`, `/media-library` | 06 Documents SOPs |
| `app/automations/`, `app/brand/`, `app/campaigns/` | `/app/automations*`, `/brand`, `/brand-studio`, `/creative-studio`, `/campaigns` | 07 Automation AI Brand |
| `app/ai/` | `/app/ai`, `/settings/ai-provider`, `/admin/ai-providers`, AI usage cards | 07 (new) AI / BYOK |
| `app/finance/` | `/app/finance/*`, `/billing*` | 08 Finance Billing |
| `app/real-estate/` | `/app/properties*` | 09 Real Estate |
| `app/contractors/` | Field service / contractors vertical | 10 Field Service |
| `app/healthcare/` | `/app/healthcare/*` | 11 Healthcare |
| `app/settings/` | `/app/settings/*` | 12 Settings Integrations |
| `app/admin/` | `/admin/*` super-admin shell | 13 Super Admin |
| `app/messaging/` | `/app/messages*`, `/app/healthcare/messages` | (new) Messaging / Shared Inbox |
| `app/shared/` | Global search, command menu, saved views, import/export wizards | (new) Shared utilities |
| `icons/admin/` | Custom admin UI icons (SVG allowed) | (Phase 2 new) |
| `icons/cms/` | Custom CMS UI icons (SVG allowed) | (Phase 2 new) |
| `icons/features/` | Custom feature illustration icons (SVG allowed) | (Phase 2 new) |
| `integrations/logos/` | PNG/WebP vendor logos | (cross-cutting) |
| `integrations/logos/svg-approved/` | Official vendor SVG logos only | (Phase 2 new) |
| `integrations/google/` | Google Workspace + Drive + Docs + Calendar + Sheets + Contacts | 12 (sub) |
| `integrations/microsoft/` | Microsoft 365 + Outlook + OneDrive | 12 (sub) |
| `integrations/meta/` | Meta Business + Messenger + Instagram + WhatsApp | 12 (sub) |

## Page → closest visual reference (excerpt)

| Route | File |
|---|---|
| `/app` dashboard | `app/core/workvanta-dashboard-overview.webp` |
| `/app/pipeline` | `app/crm/saas-crm-and-workflow-dashboard-design.webp` |
| `/app/leads` | `app/core/leads-management-dashboard-overview.webp` |
| `/app/calendar` | `app/calendar/workvanta-calendar-dashboard-view.webp` |
| `/app/tasks` | `app/tasks/workvanta-tasks-dashboard-interface.webp` |
| `/app/documents` | `app/documents/workvanta-document-management-dashboard-ui.webp` |
| `/app/finance/invoices` (Phase 6) | `app/finance/workvanta-invoices-dashboard-overview.webp` |
| `/app/properties` (Phase 6) | `app/real-estate/modern-property-management-dashboard-interface.webp` |
| `/app/healthcare/patients` (Phase 6) | `app/healthcare/healthcare-clinic-patient-management-dashboard.webp` |
| `/app/messages/*` (Phase 4/7) | `app/messaging/` — add the asset before shipping |
| `/app/ai` (Phase 7) | `app/ai/` — add the asset before shipping |
| `/admin` super-admin | `app/admin/platform-owner-admin-dashboard-interface.webp` |

## Status of each (V9 + Phase 2) new folder

Created empty so later phases drop assets in without reshuffling. Each has a `README.md` describing intended use.

- `app/messaging/` → `needs-visual-or-generate` per V9 CSV rows 251–252
- `app/ai/` → `needs-visual-or-generate` per V9 CSV row 259
- `app/shared/` → `needs-visual-or-generate` per V9 CSV rows 260–261
- `integrations/google/` → `needs-visual-or-generate` per V9 CSV rows 253–256
- `integrations/microsoft/` → `needs-visual-or-generate` per V9 CSV row 257
- `integrations/meta/` → `needs-visual-or-generate` per V9 CSV row 258
- `icons/admin/`, `icons/cms/`, `icons/features/` → ready for custom WorkVanta SVG icons (Phase 2)
- `integrations/logos/svg-approved/` → ready for official vendor SVG logos (Phase 2)
- `brand/svg-approved/` → ready for WorkVanta brand SVGs (Phase 2)
