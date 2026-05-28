-- WorkVanta V8 Phase 1 — Integration multi-account model, encrypted OAuth
-- tokens, integration sync logs, plan_feature_limits + subscription_items,
-- generic search_index, and deprecation of legacy inbox_* tables that
-- migration 0013 superseded with message_threads / messages.

-- 1. integration_accounts (one row per external account inside a connection)
-- The existing `integration_connections` table is workspace×integration. A
-- single connection can hold multiple external accounts (e.g. Meta Business
-- with several pages, Google Workspace with multiple user mailboxes, Stripe
-- with multiple connected merchants). This table normalizes that.
create table if not exists public.integration_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_connection_id uuid not null
    references public.integration_connections(id) on delete cascade,
  provider text not null,
  external_account_id text not null,
  external_account_label text,
  external_account_email text,
  external_account_url text,
  scopes text[] not null default '{}'::text[],
  metadata_json jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  status text not null default 'connected'
    check (status in ('connected','needs_config','expired','error','disabled','rate_limited')),
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (integration_connection_id, external_account_id)
);

drop trigger if exists integration_accounts_updated on public.integration_accounts;
create trigger integration_accounts_updated before update on public.integration_accounts
  for each row execute function public.set_updated_at();

create index if not exists idx_integration_accounts_workspace
  on public.integration_accounts(workspace_id);
create index if not exists idx_integration_accounts_provider
  on public.integration_accounts(provider, status);

alter table public.integration_accounts enable row level security;

drop policy if exists "integration_accounts read members" on public.integration_accounts;
create policy "integration_accounts read members"
  on public.integration_accounts for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "integration_accounts write admins" on public.integration_accounts;
create policy "integration_accounts write admins"
  on public.integration_accounts for all
  using (public.has_workspace_role(workspace_id, array['owner','admin']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']));

-- 2. integration_oauth_tokens (encrypted at rest, never to the browser) ----
-- Tokens are stored as ciphertext (managed by the AI encryption helper
-- pattern from 0014). Only the server can decrypt. Members never read this
-- table; admins read metadata only via a view in Phase 7.
create table if not exists public.integration_oauth_tokens (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  account_id uuid not null references public.integration_accounts(id) on delete cascade,
  encrypted_access_token text not null,
  encrypted_refresh_token text,
  token_type text not null default 'Bearer',
  scope text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  encryption_key_id text not null,
  rotated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists integration_oauth_tokens_updated on public.integration_oauth_tokens;
create trigger integration_oauth_tokens_updated before update on public.integration_oauth_tokens
  for each row execute function public.set_updated_at();

create index if not exists idx_oauth_tokens_account
  on public.integration_oauth_tokens(account_id);
create index if not exists idx_oauth_tokens_expiry
  on public.integration_oauth_tokens(access_token_expires_at)
  where access_token_expires_at is not null;

alter table public.integration_oauth_tokens enable row level security;

-- No SELECT policy for normal users. Only the service role (server) reads.
drop policy if exists "oauth_tokens super admin select" on public.integration_oauth_tokens;
create policy "oauth_tokens super admin select"
  on public.integration_oauth_tokens for select
  using (public.is_super_admin());

drop policy if exists "oauth_tokens super admin write" on public.integration_oauth_tokens;
create policy "oauth_tokens super admin write"
  on public.integration_oauth_tokens for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. integration_sync_logs (per-sync_job per-attempt detail) --------------
-- sync_jobs (from 0013) tracks the job state. This table is a finer-grained
-- log of each attempt, useful for the Phase 7 SyncHistoryDrawer.
create table if not exists public.integration_sync_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  sync_job_id uuid not null references public.sync_jobs(id) on delete cascade,
  attempt integer not null default 1,
  status text not null
    check (status in ('started','succeeded','failed','partial')),
  records_processed integer not null default 0,
  records_failed integer not null default 0,
  duration_ms integer,
  error_code text,
  error_message text,
  metadata_json jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (sync_job_id, attempt)
);

create index if not exists idx_sync_logs_job_time
  on public.integration_sync_logs(sync_job_id, started_at desc);
create index if not exists idx_sync_logs_workspace_failed
  on public.integration_sync_logs(workspace_id, status)
  where status in ('failed','partial');

alter table public.integration_sync_logs enable row level security;

drop policy if exists "sync_logs read admins" on public.integration_sync_logs;
create policy "sync_logs read admins"
  on public.integration_sync_logs for select
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

drop policy if exists "sync_logs super admin all" on public.integration_sync_logs;
create policy "sync_logs super admin all"
  on public.integration_sync_logs for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 4. plan_feature_limits (per-plan caps for usage-metered features) -------
-- The pricing_plans table holds plan metadata; this table maps a plan to its
-- per-feature numeric limits (AI actions, storage, seats, contacts, etc.)
-- so Stripe price IDs and limit math can live separately from marketing copy.
create table if not exists public.plan_feature_limits (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.pricing_plans(id) on delete cascade,
  feature_key text not null,
  limit_value bigint,
  soft_limit_value bigint,
  period text not null default 'month'
    check (period in ('day','week','month','year','lifetime')),
  unit text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, feature_key, period)
);

drop trigger if exists plan_feature_limits_updated on public.plan_feature_limits;
create trigger plan_feature_limits_updated before update on public.plan_feature_limits
  for each row execute function public.set_updated_at();

alter table public.plan_feature_limits enable row level security;

drop policy if exists "plan_limits public read" on public.plan_feature_limits;
create policy "plan_limits public read"
  on public.plan_feature_limits for select
  using (true);

drop policy if exists "plan_limits super admin write" on public.plan_feature_limits;
create policy "plan_limits super admin write"
  on public.plan_feature_limits for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 5. subscription_items (per-line Stripe subscription items) --------------
-- A subscription may contain a base plan plus AI add-on items. This row
-- shape matches Stripe's `subscription_items` and lets us reconcile add-on
-- upgrades/downgrades without losing the parent subscription row.
create table if not exists public.subscription_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  kind text not null
    check (kind in ('plan','addon','overage','seat')),
  stripe_item_id text,
  stripe_price_id text,
  reference_id uuid,
  reference_label text,
  quantity integer not null default 1,
  unit_amount_cents integer,
  currency text not null default 'USD',
  status text not null default 'active'
    check (status in ('active','paused','cancelled')),
  cycle_anchor timestamptz,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subscription_id, kind, reference_id)
);

drop trigger if exists subscription_items_updated on public.subscription_items;
create trigger subscription_items_updated before update on public.subscription_items
  for each row execute function public.set_updated_at();

create index if not exists idx_subscription_items_workspace
  on public.subscription_items(workspace_id, status);

alter table public.subscription_items enable row level security;

drop policy if exists "sub_items read admins" on public.subscription_items;
create policy "sub_items read admins"
  on public.subscription_items for select
  using (public.has_workspace_role(workspace_id, array['owner','admin']));

drop policy if exists "sub_items super admin all" on public.subscription_items;
create policy "sub_items super admin all"
  on public.subscription_items for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 6. search_index (generic full-text index across modules) ----------------
-- Populated by triggers (Phase 4). Querying happens through a function that
-- enforces workspace membership; we still RLS-scope SELECT to be safe.
create table if not exists public.search_index (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  title text not null,
  body text,
  metadata_json jsonb not null default '{}'::jsonb,
  weight smallint not null default 50,
  language regconfig not null default 'english',
  tsv tsvector
    generated always as (
      setweight(to_tsvector('simple', coalesce(title,'')), 'A')
      || setweight(to_tsvector('simple', coalesce(body,'')), 'B')
    ) stored,
  indexed_at timestamptz not null default now(),
  unique (workspace_id, entity_type, entity_id)
);

create index if not exists idx_search_index_tsv
  on public.search_index using gin(tsv);
create index if not exists idx_search_index_workspace_type
  on public.search_index(workspace_id, entity_type);

alter table public.search_index enable row level security;

drop policy if exists "search_index read members" on public.search_index;
create policy "search_index read members"
  on public.search_index for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "search_index write members" on public.search_index;
create policy "search_index write members"
  on public.search_index for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- 7. Deprecate legacy inbox_* tables ---------------------------------------
-- Migration 0013 introduced message_threads + messages (with provider
-- accounts, sync jobs, webhook events, AI drafts, assignments, attachments,
-- etc.). The original inbox_threads + inbox_messages tables from 0006 are
-- superseded. Services code is updated to read from message_threads.
-- We drop here rather than rename to avoid two parallel data sources.
drop table if exists public.inbox_messages cascade;
drop table if exists public.inbox_threads cascade;
