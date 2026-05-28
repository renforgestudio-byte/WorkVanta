-- WorkVanta V8 — Shared utilities: saved views, table preferences,
-- comments, mentions, internal notes, import/export jobs.
-- Wired into CRM, tasks, clients, messages, documents, finance, etc.

-- 1. saved_views ----------------------------------------------------------
create table if not exists public.saved_views (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  scope text not null,
  name text not null,
  description text,
  config_json jsonb not null default '{}'::jsonb,
  is_shared boolean not null default false,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists saved_views_updated on public.saved_views;
create trigger saved_views_updated before update on public.saved_views
  for each row execute function public.set_updated_at();

create index if not exists idx_saved_views_workspace_scope
  on public.saved_views(workspace_id, scope)
  where deleted_at is null;
create index if not exists idx_saved_views_creator
  on public.saved_views(created_by);

alter table public.saved_views enable row level security;

-- Read: own private views + any shared views in the workspace
drop policy if exists "saved_views read own or shared" on public.saved_views;
create policy "saved_views read own or shared"
  on public.saved_views for select
  using (
    public.is_workspace_member(workspace_id)
    and (created_by = auth.uid() or is_shared = true)
  );

-- Write: only the creator (or owner/admin can also write shared views)
drop policy if exists "saved_views write own" on public.saved_views;
create policy "saved_views write own"
  on public.saved_views for all
  using (
    public.is_workspace_member(workspace_id)
    and (
      created_by = auth.uid()
      or (is_shared and public.has_workspace_role(workspace_id, array['owner','admin']))
    )
  )
  with check (
    public.is_workspace_member(workspace_id)
    and (
      created_by = auth.uid()
      or (is_shared and public.has_workspace_role(workspace_id, array['owner','admin']))
    )
  );

-- 2. user_table_preferences (per-user, per-scope column/sort prefs) ------
create table if not exists public.user_table_preferences (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null,
  visible_columns_json jsonb not null default '[]'::jsonb,
  column_widths_json jsonb not null default '{}'::jsonb,
  sort_json jsonb not null default '[]'::jsonb,
  density text not null default 'comfortable'
    check (density in ('comfortable','compact')),
  active_view_id uuid references public.saved_views(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id, scope)
);

drop trigger if exists user_table_preferences_updated on public.user_table_preferences;
create trigger user_table_preferences_updated before update on public.user_table_preferences
  for each row execute function public.set_updated_at();

create index if not exists idx_user_table_preferences_user
  on public.user_table_preferences(user_id, scope);

alter table public.user_table_preferences enable row level security;

drop policy if exists "user_table_preferences own" on public.user_table_preferences;
create policy "user_table_preferences own"
  on public.user_table_preferences for all
  using (user_id = auth.uid() and public.is_workspace_member(workspace_id))
  with check (user_id = auth.uid() and public.is_workspace_member(workspace_id));

-- 3. comments (polymorphic, attached to any record) ---------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  body text not null,
  body_html text,
  is_internal boolean not null default false,
  edited_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists comments_updated on public.comments;
create trigger comments_updated before update on public.comments
  for each row execute function public.set_updated_at();

create index if not exists idx_comments_entity
  on public.comments(workspace_id, entity_type, entity_id, created_at desc)
  where deleted_at is null;
create index if not exists idx_comments_author
  on public.comments(created_by);

alter table public.comments enable row level security;

drop policy if exists "comments read members" on public.comments;
create policy "comments read members"
  on public.comments for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "comments write members" on public.comments;
create policy "comments write members"
  on public.comments for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 4. mentions (extracted from comments/messages) ------------------------
create table if not exists public.mentions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source_type text not null
    check (source_type in ('comment','message','note','task')),
  source_id uuid not null,
  mentioned_profile_id uuid not null references public.profiles(id) on delete cascade,
  mentioned_by uuid not null references public.profiles(id) on delete cascade,
  notification_id uuid references public.notifications(id) on delete set null,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_mentions_recipient
  on public.mentions(mentioned_profile_id, acknowledged_at);
create index if not exists idx_mentions_source
  on public.mentions(workspace_id, source_type, source_id);

alter table public.mentions enable row level security;

drop policy if exists "mentions read members" on public.mentions;
create policy "mentions read members"
  on public.mentions for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "mentions write members" on public.mentions;
create policy "mentions write members"
  on public.mentions for insert
  with check (public.can_write_workspace(workspace_id));

drop policy if exists "mentions update recipient" on public.mentions;
create policy "mentions update recipient"
  on public.mentions for update
  using (mentioned_profile_id = auth.uid())
  with check (mentioned_profile_id = auth.uid());

-- 5. internal_notes (polymorphic, owner-only visibility option) ---------
create table if not exists public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  body text not null,
  visibility text not null default 'team'
    check (visibility in ('team','admin','private')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists internal_notes_updated on public.internal_notes;
create trigger internal_notes_updated before update on public.internal_notes
  for each row execute function public.set_updated_at();

create index if not exists idx_internal_notes_entity
  on public.internal_notes(workspace_id, entity_type, entity_id, created_at desc)
  where deleted_at is null;

alter table public.internal_notes enable row level security;

drop policy if exists "internal_notes read by visibility" on public.internal_notes;
create policy "internal_notes read by visibility"
  on public.internal_notes for select
  using (
    public.is_workspace_member(workspace_id)
    and (
      visibility = 'team'
      or (visibility = 'admin' and public.has_workspace_role(workspace_id, array['owner','admin']))
      or (visibility = 'private' and created_by = auth.uid())
    )
  );

drop policy if exists "internal_notes write own" on public.internal_notes;
create policy "internal_notes write own"
  on public.internal_notes for all
  using (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  )
  with check (
    public.is_workspace_member(workspace_id)
    and created_by = auth.uid()
  );

-- 6. import_jobs + import_job_rows --------------------------------------
create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  source text not null
    check (source in ('csv','google_sheets','google_contacts','xlsx','api')),
  source_metadata_json jsonb not null default '{}'::jsonb,
  storage_path text,
  total_rows integer,
  rows_succeeded integer not null default 0,
  rows_failed integer not null default 0,
  rows_skipped integer not null default 0,
  column_mapping_json jsonb not null default '{}'::jsonb,
  options_json jsonb not null default '{}'::jsonb,
  status text not null default 'queued'
    check (status in ('queued','validating','running','succeeded','partial','failed','cancelled')),
  error_message text,
  started_at timestamptz,
  ended_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists import_jobs_updated on public.import_jobs;
create trigger import_jobs_updated before update on public.import_jobs
  for each row execute function public.set_updated_at();

create index if not exists idx_import_jobs_workspace
  on public.import_jobs(workspace_id, created_at desc);
create index if not exists idx_import_jobs_status
  on public.import_jobs(workspace_id, status, created_at desc);

alter table public.import_jobs enable row level security;

drop policy if exists "import_jobs read members" on public.import_jobs;
create policy "import_jobs read members"
  on public.import_jobs for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "import_jobs write members" on public.import_jobs;
create policy "import_jobs write members"
  on public.import_jobs for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

create table if not exists public.import_job_rows (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_job_id uuid not null references public.import_jobs(id) on delete cascade,
  row_number integer not null,
  raw_data_json jsonb,
  parsed_data_json jsonb,
  status text not null default 'pending'
    check (status in ('pending','succeeded','failed','skipped','duplicate')),
  created_entity_type text,
  created_entity_id uuid,
  error_message text,
  validation_errors_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_import_job_rows_job
  on public.import_job_rows(import_job_id, row_number);
create index if not exists idx_import_job_rows_status
  on public.import_job_rows(import_job_id, status);

alter table public.import_job_rows enable row level security;

drop policy if exists "import_job_rows read members" on public.import_job_rows;
create policy "import_job_rows read members"
  on public.import_job_rows for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "import_job_rows write members" on public.import_job_rows;
create policy "import_job_rows write members"
  on public.import_job_rows for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 7. export_jobs ---------------------------------------------------------
create table if not exists public.export_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  format text not null
    check (format in ('csv','xlsx','json','pdf','google_sheets')),
  filters_json jsonb not null default '{}'::jsonb,
  columns_json jsonb not null default '[]'::jsonb,
  saved_view_id uuid references public.saved_views(id) on delete set null,
  row_count integer,
  -- Output stored in Supabase storage (see 0007 buckets) — referenced via path.
  storage_path text,
  external_url text,
  status text not null default 'queued'
    check (status in ('queued','running','succeeded','failed','cancelled','expired')),
  error_message text,
  expires_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists export_jobs_updated on public.export_jobs;
create trigger export_jobs_updated before update on public.export_jobs
  for each row execute function public.set_updated_at();

create index if not exists idx_export_jobs_workspace
  on public.export_jobs(workspace_id, created_at desc);

alter table public.export_jobs enable row level security;

drop policy if exists "export_jobs read own and admins" on public.export_jobs;
create policy "export_jobs read own and admins"
  on public.export_jobs for select
  using (
    public.is_workspace_member(workspace_id)
    and (
      created_by = auth.uid()
      or public.has_workspace_role(workspace_id, array['owner','admin','manager'])
    )
  );

drop policy if exists "export_jobs write members" on public.export_jobs;
create policy "export_jobs write members"
  on public.export_jobs for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 8. Default AI usage limits (seed per workspace via trigger) -----------
-- When a workspace is created we want a reasonable workspace-wide default
-- limit. The starter default (250 actions/month) matches the Starter plan.
create or replace function public.seed_default_ai_usage_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.ai_usage_limits
    (workspace_id, scope, monthly_action_limit, alert_threshold_pct, hard_block_on_limit)
  values (new.id, 'workspace', 250, 80, true)
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists workspaces_seed_ai_limit on public.workspaces;
create trigger workspaces_seed_ai_limit
  after insert on public.workspaces
  for each row execute function public.seed_default_ai_usage_limit();
