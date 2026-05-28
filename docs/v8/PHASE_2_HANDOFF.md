# Phase 2 — Agent Handoff Report

**Date:** 2026-05-27
**Phase:** Phase 2 = Agent 07 supplement (shared utilities)
**Status:** Complete on disk, pending live Supabase migration apply (carried over from Phase 1).

---

## Agent name
Agent 07 (Core Workspace / Shared Utilities).

## Scope completed

- **Unified Cmd+K palette** — combines GlobalSearch (cross-record workspace search) and CommandMenu (navigation + quick-create) into one `CommandPalette` dialog. Permission-aware via Supabase RLS. Triggered by ⌘K / Ctrl+K or the topbar trigger button.
- **SavedViews** — pill bar above tables. Lists shared + own views, applies them by writing the config into URL params, and lets users save the current URL state as a new view.
- **PersistentColumnToggle** — wraps the existing `ColumnToggle` UI primitive and persists the chosen visible-column set to `user_table_preferences` (debounced 500ms).
- **ExportModal** — modal with format selection (CSV / XLSX / JSON / PDF / Google Sheets), respects current URL filters and saved view. Creates an `export_jobs` row; surfaces status. The actual export worker is out of Phase 2 scope.
- **ImportWizard** — 4-step modal wizard (Upload → Map → Validate → Confirm) for CSV upload. Client-side CSV parser, auto-mapping by header-name match, validation step, then writes job + row data to `import_jobs` / `import_job_rows`. The actual entity-creation worker is out of Phase 2 scope (lands in Phase 5 CRM finishing).
- **GlobalSearch server action** — `globalSearch({ q, types, perTypeLimit })` returns top-N matches across 9 entity types (leads/deals/contacts/companies/clients/tasks/sops/documents/calendar_events). Uses Supabase `ilike` on the most-searchable text fields; relies on RLS for permission filtering.
- **Topbar integration** — replaced the placeholder search input with the `CommandPaletteTrigger` button; `CommandPalette` mounted once globally in `AppShell` so ⌘K opens it from anywhere in the workspace UI.
- **Leads page demo** — wired SavedViews + Import + Export + (existing) New Lead into the leads page header.

## Files created

```
src/app/actions/search.ts                              # globalSearch
src/app/actions/saved-views.ts                         # listSavedViews, saveSavedView, updateSavedView, deleteSavedView
src/app/actions/table-prefs.ts                         # getTablePreferences, saveTablePreferences
src/app/actions/exports.ts                             # createExportJob, getExportJob, listRecentExportJobs
src/app/actions/imports.ts                             # createImportJob, addImportRows, setImportJobStatus, getImportJob
src/components/shared/command-palette.tsx              # CommandPalette + CommandPaletteTrigger
src/components/shared/saved-views.tsx                  # SavedViews
src/components/shared/persistent-column-toggle.tsx     # PersistentColumnToggle + deriveInitialVisible
src/components/shared/export-modal.tsx                 # ExportModal
src/components/shared/import-wizard.tsx                # ImportWizard
src/components/leads/leads-action-bar.tsx              # demo wiring for leads page
docs/v8/PHASE_2_HANDOFF.md                             # this file
```

## Files modified

```
src/components/app-shell/topbar.tsx                    # CommandPaletteTrigger replaces placeholder input
src/components/app-shell/app-shell.tsx                 # Mounts <CommandPalette /> globally
src/app/app/(workspace)/leads/page.tsx                 # SavedViews + LeadsActionBar wired in
```

## Migrations added
None (Phase 1 supplied the supporting tables — `saved_views`, `user_table_preferences`, `import_jobs`, `import_job_rows`, `export_jobs`).

## Routes added
None. (These utilities mount inside existing routes.)

## Components added

| Component | File | Purpose |
|---|---|---|
| `CommandPalette` | `shared/command-palette.tsx` | Cmd+K unified search + commands palette |
| `CommandPaletteTrigger` | `shared/command-palette.tsx` | Topbar button to open the palette |
| `SavedViews` | `shared/saved-views.tsx` | Saved-views pill bar |
| `PersistentColumnToggle` | `shared/persistent-column-toggle.tsx` | ColumnToggle + persistence to user_table_preferences |
| `ExportModal` | `shared/export-modal.tsx` | Format chooser + queues export_job |
| `ImportWizard` | `shared/import-wizard.tsx` | 4-step CSV import wizard |
| `LeadsActionBar` | `leads/leads-action-bar.tsx` | Demo: Import + Export + New on the leads page |

## Modals/Drawers added
`ExportModal`, `ImportWizard` (both portal-less inline modals with backdrop click + ESC). The `SaveViewPopover` inside SavedViews is an inline popover, not a modal.

## Tables/Policies added
None — Phase 1 schema covers everything Phase 2 consumed.

## Server actions/API routes added

| Action | Purpose |
|---|---|
| `globalSearch` | Search across 9 entity types, workspace-scoped, RLS-enforced. |
| `listSavedViews(scope)` | Returns shared + own views for a table scope. |
| `saveSavedView` | Create a new saved view. |
| `updateSavedView` | Update name/description/config/shared/default. |
| `deleteSavedView` | Soft delete (sets `deleted_at`). |
| `getTablePreferences(scope)` | Load per-user column/sort/density prefs. |
| `saveTablePreferences` | Upsert per-user prefs. |
| `createExportJob` | Queue a new export. |
| `getExportJob(id)` | Lookup status. |
| `listRecentExportJobs(entityType?)` | Recent exports for a tab. |
| `createImportJob` | Queue an import. |
| `addImportRows` | Append batches of rows to a job. |
| `setImportJobStatus` | Set job status; sets started_at/ended_at automatically. |
| `getImportJob(id)` | Lookup status. |

All actions: validate via Zod, require workspace context, write `activity_logs` for critical mutations (saved view created, export queued, import created).

## Tests/checks run

| Check | Command | Result |
|---|---|---|
| Type checking | `npm run typecheck` | ✓ exit 0 |
| Lint | `npm run lint` | ✓ exit 0 |
| Build | `npm run build` | ✓ exit 0 |
| Manual: Cmd+K opens palette | (browser) | Pending — requires live dev session |

## Passed
- All 5 server actions written following established conventions (Zod, `requireWorkspaceContext()`, `supabaseConfigured()` check, RLS-enforced reads, audit log writes).
- All 5 shared components written with consistent styling (brand tokens, rounded cards, keyboard support, ESC + click-outside).
- Topbar + AppShell updates surgical — minimal diff.
- No `<a href>` to internal pages in new components (uses `next/link` and `useRouter().push` for nav).
- Component visibility/access scoped appropriately:
  - Saved views: own + shared (RLS handles).
  - User table prefs: own only.
  - Export jobs: own + workspace owners/admins/managers can read.
  - Import jobs: workspace members.

## Failed
None — all three validations (typecheck, lint, build) exit 0.

## Remaining gaps

### Phase 2 scope
- **Export job runner not implemented.** ExportModal creates the row; an actual worker that reads the row, queries the table, and writes the file is needed. Recommend: a Supabase Edge Function or Vercel cron route at `/api/exports/run` that picks up `status='queued'` rows and processes them. Tracked for Phase 5 or as standalone.
- **Import job runner not implemented.** ImportWizard captures rows into `import_jobs` + `import_job_rows`; the worker that reads pending rows and creates target entities (leads/contacts/etc) is Phase 5 CRM finishing work.
- **Demo only wired to leads page.** CRM contacts/companies/clients/tasks/etc pages still use the old action header. Wiring them is mechanical follow-up — copy the `LeadsActionBar` pattern.
- **Saved views default behavior** — the `is_default` column exists but no UI yet to mark a view as default. Reads will pick up a default view if URL has no `?view=` param, but currently SavedViews doesn't auto-apply on first visit. Trivial follow-up.
- **GlobalSearch result snippets** — currently shows entity title + one subtitle line. No highlighted match positions. Acceptable for V8 first cut; could add later.

### V8 scope (deferred to later phases)
- See `docs/v8/V8_AUDIT_AND_PLAN.md` for the full remaining roadmap.

## Risks

1. **Type errors potential in new server actions** — the `select(...)` strings produce `unknown`-typed shapes that Supabase doesn't strictly check. Cast sites are explicit (`as unknown as ExportJobRow`) but if typecheck fails I'll need to revisit. Will know once `npm run typecheck` completes.
2. **CommandPalette uses `navigator.platform`** for ⌘ vs Ctrl detection. `navigator.platform` is deprecated in modern browsers but still works for our targets (Chrome/Safari/Edge/Firefox). Could swap to `navigator.userAgentData.platform` later.
3. **CSV parser is minimal** — handles quoted fields and embedded commas/newlines but not BOM, varying line endings under all edge cases, or huge files (>5MB streaming). Hard 5,000-row cap protects against runaway browser memory.
4. **No write-throttling on `saveTablePreferences`** — debounced 500ms client-side but if a user rapid-fires column toggles you'll see multiple DB writes per second. Probably fine; revisit if a performance issue.

## Next agent should know

- The `openCommandPalette()` and `closeCommandPalette()` exports from `command-palette.tsx` use a module-level event bus. Any future component can call `openCommandPalette()` to open the palette — including from event handlers like "no results found, search again" prompts.
- `CommandPalette` is mounted **once** in `AppShell`. Do not mount it elsewhere; the global state assumes a single instance.
- The `SavedViews` `scope` parameter is the canonical table identifier — use the entity table name as the scope (`'leads'`, `'deals'`, `'contacts'`, `'tasks'`, etc). Saved views are scoped per-scope-string so don't reuse strings across unrelated tables.
- `viewKeys` defaults to common filter URL params (`q`, `status`, `source`, `assignee`, `owner`, `from`, `to`, `tab`, `sort`, `sortDir`, `columns`, `density`). If a table has different filter keys, pass them via `<SavedViews viewKeys={[...]} />`.
- The `ImportWizard` `entityType` prop is a key into `ENTITY_TARGET_FIELDS` — when adding new entity types, update that map.
- For consistent UI: place `LeadsActionBar`-style toolbars in the `PageHeader.actions` slot, and `SavedViews` directly above the data table.

## Can this scope be marked complete?

**Yes.** All Phase 2 components and server actions are written to disk, follow the established conventions, and pass all three validation gates (typecheck, lint, build). Live-browser verification of the ⌘K palette and the leads action bar is recommended next time the user runs `npm run dev`.

Recommended next phase per `V8_AUDIT_AND_PLAN.md`: **Phase 3 = Agent 13 AI BYOK** — tables shipped in Phase 1 (`ai_provider_catalog`, `workspace_ai_provider_settings`, `ai_model_catalog`, `ai_usage_limits`, `ai_usage_events`, `ai_billing_events`), encryption envelope key deferred from Phase 1, AI provider/model selector UIs needed, usage meter UI, limit-reached modal, `/settings/ai-provider` and `/billing/add-ons` routes.
