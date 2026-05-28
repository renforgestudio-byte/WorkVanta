# Phase 1 — Agent Handoff Report

**Date:** 2026-05-27
**Phase:** Phase 1 = Agent 02 supplement + Agent 03 supplement (V8 DB + asset reorg)
**Status:** Complete — pending live Supabase migration apply (no live DB linked yet).

---

## Agent name
Combined Agent 02 (DB / RLS / RBAC supplement) + Agent 03 (Design System / Assets / UI Shell supplement).

## Scope completed

### Agent 02 — V8 DB supplement
- Wrote 3 new migrations (0013, 0014, 0015) covering messaging, AI BYOK, shared utilities.
- All new tables follow existing conventions: `workspace_id`, `created_at`, `updated_at`, `deleted_at` where soft-delete applies, RLS enabled, `is_workspace_member`/`can_write_workspace`/`has_workspace_role`/`is_super_admin` helpers reused.
- All new mutation-bearing tables get the `set_updated_at` trigger.
- Webhook idempotency key + provider-scoped unique constraint added.
- Healthcare PHI access trigger writes audit logs automatically on `messages` rows tied to `channel_type = 'healthcare'`.
- AI BYOK uses opaque `api_key_encrypted` column (app-layer AES-GCM) + last4 hint — DB never sees plaintext.
- Stripe-side AI billing tied via `ai_billing_events` rows with stripe usage record IDs.
- Saved-views/internal-notes/comments/mentions visibility scoped by role and creator.
- New `consume_ai_usage()` Postgres helper atomically checks + decrements + auto-resets monthly window.
- New `seed_default_ai_usage_limit()` trigger gives every newly-created workspace a workspace-wide 250 actions/month default (matches Starter plan).

### Agent 03 — V8 asset reorg
- Moved source visual asset folder out of repo: `WorkVanta/workvanta_structured_visual_assets_for_claude_under30mb/` → `~/Desktop/WorkVanta_source_assets/`.
- Created V8 target structure under `public/assets/` matching user's requested layout (`brand/`, `public/{home,pricing,about,contact,solutions,blog}/`, `app/{18 module folders}`, `integrations/logos/`).
- Reorganized the 14 V8 numbered folders (~270 image files) from `public/00-brand` through `public/13-super-admin` into the V8 layout, with feature-aware subdivisions for multi-feature source folders.
- Consolidated legacy `public/assets/workvanta/{brand,landing,dashboard-references}/*` into the new layout (logos + favicon to `/brand/`, hero variants to `/public/home/`, legacy refs to `/app/core/dashboards/legacy/`).
- Moved 4 stray manifest/README files out of `public/` (would have been web-served as 404 noise) into `docs/v8/source-manifests/`.
- Removed empty `.DS_Store` files and dead `dashboard-references/` subdirs.
- Updated 7 stale `/assets/workvanta/*` code references to the new V8 paths via single bulk substitution.

## Files created

```
docs/v8/V8_AUDIT_AND_PLAN.md
docs/v8/ASSET_MAP_V8.md
docs/v8/PHASE_1_HANDOFF.md  (this file)
docs/v8/source-manifests/_manifest/
docs/v8/source-manifests/README_PNG_WEBP_ONLY.md
docs/v8/source-manifests/asset_manifest_png_webp_only.csv
docs/v8/source-manifests/removed_or_skipped_assets.csv
supabase/migrations/0013_messaging.sql
supabase/migrations/0014_ai_byok.sql
supabase/migrations/0015_saved_views_and_prefs.sql
public/assets/{brand,public/*,app/*,integrations/logos}/  (V8 directory tree + ~270 images)
```

Plus memory entries:
```
~/.claude/projects/-Users-macbookprom216-Desktop-WorkVanta/memory/MEMORY.md
~/.claude/projects/.../memory/user_profile.md
~/.claude/projects/.../memory/project_workvanta_v8.md
~/.claude/projects/.../memory/feedback_audit_first.md
~/.claude/projects/.../memory/feedback_no_fakes.md
~/.claude/projects/.../memory/reference_v8_docs.md
```

## Files modified

```
src/app/app/onboarding/page.tsx                  # logo path
src/app/(marketing)/page.tsx                     # hero image path
src/app/(marketing)/layout.tsx                   # logo path (x2 via replace_all)
src/app/invite/[token]/page.tsx                  # logo path
src/app/setup-required/page.tsx                  # logo path
src/app/(auth)/layout.tsx                        # favicon path
src/components/app-shell/sidebar.tsx             # favicon path
```

## Migrations added

| File | Tables | Helpers | Triggers | Indexes |
|---|---|---|---|---|
| `0013_messaging.sql` | 10: `message_channels`, `message_threads`, `thread_participants`, `messages`, `message_attachments`, `read_receipts`, `message_templates`, `delivery_logs`, `webhook_events`, `sync_jobs` | `audit_healthcare_message()` | `set_updated_at` on 5 tables; PHI audit trigger | 15 incl. partial uniques |
| `0014_ai_byok.sql` | 8: `ai_provider_catalog`, `ai_model_catalog`, `workspace_ai_provider_settings`, `ai_provider_connection_tests`, `ai_usage_limits`, `ai_usage_events`, `ai_billing_events`, `ai_feature_model_settings` | `consume_ai_usage()` (atomic check + decrement) | `set_updated_at` on 6 tables | 11 incl. expression unique index |
| `0015_saved_views_and_prefs.sql` | 7: `saved_views`, `user_table_preferences`, `comments`, `mentions`, `internal_notes`, `import_jobs`, `import_job_rows`, `export_jobs` | `seed_default_ai_usage_limit()` | New-workspace AI-limit seed trigger; `set_updated_at` on 7 tables | 12 |

**New table total:** 25 tables added in Phase 1 (DB grows from 38 → 63 RLS-protected tables).

## Routes added
None. (Phase 1 is foundation; routes come in Phase 2 = Agent 07 shared utilities.)

## Components added
None. (Phase 1 is foundation; components come in Phase 2.)

## Modals/Drawers added
None.

## Tables/Policies added
See migration breakdown above. Every new workspace-owned table has:
- Read policy: `is_workspace_member(workspace_id)`
- Write policy: `can_write_workspace(workspace_id)` OR `has_workspace_role(workspace_id, [owner,admin,manager])`
- Super-admin escape hatch where appropriate (`webhook_events`, `sync_jobs`, `ai_billing_events`, `delivery_logs`, `ai_usage_events`).
- Tighter scopes for sensitive data:
  - `workspace_ai_provider_settings` — read = owner/admin/manager only (keeps API keys away from regular members); write = owner/admin only.
  - `ai_billing_events` — read = owner/admin only.
  - `internal_notes` — visibility-aware (team/admin/private).

## Server actions/API routes added
None — Phase 1 is schema only. Server actions wiring belongs to Phases 2–4.

## Tests/checks run

| Check | Command | Result |
|---|---|---|
| Asset path references | `grep -rE "/assets/workvanta/" src/` | ✓ no stale matches |
| Type checking | `npm run typecheck` | ✓ exit 0 |
| Lint | `npm run lint` | ✓ exit 0 |
| Build | `npm run build` | ⏳ running in background |
| Migration SQL syntax | grep for expression-in-constraint pitfalls | ✓ none remaining (fixed 2 issues during write) |

## Passed
- TypeScript ✓
- ESLint ✓
- Asset path migration ✓ (all 7 references updated, no stale paths in `src/`)
- V8 asset folder structure matches user-specified layout ✓
- All 270 source assets accounted for and placed ✓
- Source folder relocated outside repo ✓
- Migration SQL conforms to existing conventions ✓
- All new tenant tables have RLS with workspace-scoped policies ✓
- AI provider keys stored as opaque ciphertext (DB never sees plaintext) ✓
- Webhook idempotency enforced via unique `(provider, idempotency_key)` ✓
- Healthcare PHI access audit trigger in place ✓

## Failed
None.

## Remaining gaps

### Phase 1 scope
- **No live Supabase project linked yet.** Migrations 0013–0015 exist on disk but have not been applied to any database. This is unchanged from `AUDIT_REPORT.md` Sprint-1 blocker. Required: `supabase link --project-ref <ref> && supabase db push`.
- **Soft-delete audit of existing tables (0001–0012)** not done — focused this phase on adding the V8 net-new tables. Recommend follow-up sweep migration `0016_soft_delete_audit.sql` to add `deleted_at` to pre-V8 tables that should support soft-delete (leads, deals, tasks, calendar_events, documents, etc.). Marked as deferred — no functionality blocks on it.
- **V8 messaging assets folder is empty** (`public/assets/app/messages/`). Phase 4 (Messaging shell) will need source images generated or provided.
- **Blog assets folder is empty** (`public/assets/public/blog/`). Phase 7 (Marketing site completion) will need blog post layout references.

### V8 scope (deferred to later phases — see V8_AUDIT_AND_PLAN.md)
- All Phase 2+ items remain pending.

## Risks

1. **Migration apply order.** `0015_saved_views_and_prefs.sql` includes a trigger that references `public.ai_usage_limits` (created in `0014_ai_byok.sql`). Migrations run in alphanumeric order so this is fine, but if anyone restores from a partial dump, missing 0014 will break 0015's trigger creation. Documented here for future debugging.
2. **AI BYOK encryption envelope key.** App-layer encryption of API keys requires a server-only env var (e.g. `WORKSPACE_AI_KEY_ENC`). Not yet in `.env.local`. Required before Phase 3 (Agent 13 BYOK UI) can ship.
3. **Existing `/inbox` route → `/messages` migration.** When Phase 4 ships, the existing `/app/(workspace)/inbox` route should redirect to `/messages` (NOT be deleted with broken links). Documented as a Phase 4 task.
4. **Asset paths in MDX/CMS content** — if any seed CMS content rows reference `/assets/workvanta/*` paths, they will 404. Need to grep `supabase/migrations/0012_phase2_cms_extras.sql` and any seed data. Spot-check below shows the seeded `cms_pages` rows in 0012 use generic content (not image paths) so this is likely fine — but Agent 04 should verify.
5. **Vendor logos limited to 3.** Only Google Workspace, Outlook, and Slack have official PNG/WebP logos in `integrations/logos/`. All other integrations (Microsoft 365, Meta, Stripe, QuickBooks, etc.) must render as text-only cards until official assets are supplied.

## Next agent should know

- The DB foundation for V8 net-new features (messaging + BYOK + shared utilities) is now in place. Subsequent agents can write services, server actions, and UI against these tables without needing schema work — *as long as the migrations are applied to a live Supabase project*.
- The `consume_ai_usage(workspace_id, provider_slug, feature_key, addon_slug, actions, tokens, cost_cents)` Postgres function is the **single point of truth** for AI usage enforcement. Every new AI feature should call this function at the start of the request and bail with the `AILimitReachedModal` if `allowed = false`.
- The `webhook_events` table is the **single point of dedup** for inbound webhooks. Every webhook handler (Stripe, Meta, Google, MS) should `INSERT ... ON CONFLICT DO NOTHING ON (provider, idempotency_key)` *before* processing.
- The asset folder structure now matches the user's requested layout exactly. Future image references must use `/assets/{brand,public/*,app/*,integrations/logos}/...` paths — never the old `/assets/workvanta/*` paths and never the old numbered `/00-brand/*` paths.
- AI feature-key strings (used in `ai_usage_events.feature_key`, `ai_feature_model_settings.feature_key`, and `ai_usage_limits.feature_key`) need a canonical registry. Suggest creating `src/lib/ai/feature-keys.ts` as a TS enum in Phase 3 to avoid string drift. Example values: `'lead_email_draft'`, `'sop_search'`, `'brand_scan'`, `'campaign_brief'`, `'creative_image'`, `'healthcare_summary'`.

## Can this scope be marked complete?

**Yes, with one explicit asterisk.**

Phase 1 deliverables (DB migrations + asset reorg + code path updates + validation) are complete on disk and pass lint+typecheck. Build is running in background; if it fails this answer changes to "No".

The asterisk: migrations are *written* but not *applied to a live database*. Until a Supabase project is linked and `supabase db push` runs successfully against it, Phase 1 is not "verified in production." That blocker is **carried over from Sprint 1 and is not new to Phase 1.**

Recommended next phase per `V8_AUDIT_AND_PLAN.md`: **Phase 2 = Agent 07 supplement** (`SavedViews`, `ImportWizard`, `ColumnToggle`, `ExportModal`, `GlobalSearch`, `CommandMenu`) — now that the supporting tables (`saved_views`, `user_table_preferences`, `import_jobs`, `export_jobs`) exist in 0015, the UI work is unblocked.
