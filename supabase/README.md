# WorkVanta Supabase

This directory contains the WorkVanta PostgreSQL schema, RLS policies, and storage bucket setup.

## Apply migrations

Using the Supabase CLI:

```bash
supabase link --project-ref <ref>
supabase db push
```

Or run each `.sql` file in order against the project SQL editor:

1. `0001_extensions_and_helpers.sql` — enums, RLS helper functions
2. `0002_identity_and_workspaces.sql` — profiles, workspaces, members, invitations, business profiles
3. `0003_crm_pipeline.sql` — CRM (companies, contacts, clients, leads, pipelines, deals)
4. `0004_productivity.sql` — tasks, calendar events, meetings, timesheets
5. `0005_knowledge_brand_creative.sql` — SOPs, documents, brand profiles, creative
6. `0006_marketing_ops.sql` — campaigns, inbox, automations, integrations, AI, billing
7. `0007_storage_and_catalog.sql` — storage buckets + integration catalog seed

## Multi-tenant isolation

Every workspace-owned table:
- has a `workspace_id` column
- has RLS enabled
- restricts SELECT to `public.is_workspace_member(workspace_id)`
- restricts writes to `public.can_write_workspace(workspace_id)` (owner/admin/manager/member)
- a few admin-only operations use `public.can_manage_workspace(workspace_id)` (owner/admin)

## Storage layout

Object name convention: `<workspace_id>/<path>` for private buckets so RLS can
parse the prefix and check membership.
