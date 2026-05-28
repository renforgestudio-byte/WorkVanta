-- WorkVanta V8 — Messaging / Shared Inbox foundation
-- Adds: message_channels (per-workspace provider config),
-- message_threads, messages, message_attachments, message_templates,
-- read_receipts, delivery_logs, webhook_events (idempotent), sync_jobs.
-- All workspace-owned tables use workspace_id + RLS. Soft delete via deleted_at.

-- 1. message_channels -----------------------------------------------------
-- A workspace's specific configured channel (one row per channel per workspace).
-- For email, the channel ties to an integration_connections row.
create table if not exists public.message_channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  type text not null check (type in (
    'internal','team','client','lead',
    'email','meta','messenger','instagram','whatsapp','sms','healthcare'
  )),
  name text not null,
  description text,
  connection_id uuid references public.integration_connections(id) on delete set null,
  config_json jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  status text not null default 'active'
    check (status in ('active','paused','error','disconnected')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, type, name)
);

drop trigger if exists message_channels_updated on public.message_channels;
create trigger message_channels_updated before update on public.message_channels
  for each row execute function public.set_updated_at();

create index if not exists idx_message_channels_workspace
  on public.message_channels(workspace_id);
create index if not exists idx_message_channels_type
  on public.message_channels(workspace_id, type)
  where deleted_at is null;

alter table public.message_channels enable row level security;

drop policy if exists "message_channels read members" on public.message_channels;
create policy "message_channels read members"
  on public.message_channels for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_channels write members" on public.message_channels;
create policy "message_channels write members"
  on public.message_channels for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 2. message_threads ------------------------------------------------------
create table if not exists public.message_threads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel_id uuid references public.message_channels(id) on delete set null,
  channel_type text not null,
  subject text,
  provider_thread_id text,
  related_entity_type text,
  related_entity_id uuid,
  assigned_to uuid references public.profiles(id),
  status text not null default 'open'
    check (status in ('open','snoozed','closed','archived','spam')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  is_read boolean not null default false,
  last_message_at timestamptz,
  last_message_preview text,
  unread_count integer not null default 0,
  participant_count integer not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, channel_id, provider_thread_id)
);

drop trigger if exists message_threads_updated on public.message_threads;
create trigger message_threads_updated before update on public.message_threads
  for each row execute function public.set_updated_at();

create index if not exists idx_message_threads_workspace
  on public.message_threads(workspace_id);
create index if not exists idx_message_threads_status
  on public.message_threads(workspace_id, status, last_message_at desc)
  where deleted_at is null;
create index if not exists idx_message_threads_assignee
  on public.message_threads(assigned_to, status)
  where deleted_at is null;
create index if not exists idx_message_threads_entity
  on public.message_threads(workspace_id, related_entity_type, related_entity_id)
  where related_entity_id is not null;

alter table public.message_threads enable row level security;

drop policy if exists "message_threads read members" on public.message_threads;
create policy "message_threads read members"
  on public.message_threads for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_threads write members" on public.message_threads;
create policy "message_threads write members"
  on public.message_threads for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 3. thread_participants --------------------------------------------------
create table if not exists public.thread_participants (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  external_handle text,
  external_name text,
  role text not null default 'participant'
    check (role in ('owner','participant','watcher','external')),
  added_at timestamptz not null default now(),
  removed_at timestamptz,
  -- Either profile_id or external_handle must be set
  check (profile_id is not null or external_handle is not null)
);

-- Unique participant per thread (separate partial indexes for internal vs external).
create unique index if not exists uniq_thread_participants_internal
  on public.thread_participants(thread_id, profile_id)
  where profile_id is not null;
create unique index if not exists uniq_thread_participants_external
  on public.thread_participants(thread_id, external_handle)
  where external_handle is not null and profile_id is null;

create index if not exists idx_thread_participants_workspace
  on public.thread_participants(workspace_id);
create index if not exists idx_thread_participants_profile
  on public.thread_participants(profile_id)
  where profile_id is not null;

alter table public.thread_participants enable row level security;

drop policy if exists "thread_participants read members" on public.thread_participants;
create policy "thread_participants read members"
  on public.thread_participants for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "thread_participants write members" on public.thread_participants;
create policy "thread_participants write members"
  on public.thread_participants for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 4. messages -------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  sender_profile_id uuid references public.profiles(id),
  sender_external_handle text,
  sender_name text,
  direction text not null check (direction in ('inbound','outbound','internal')),
  body_text text,
  body_html text,
  message_type text not null default 'message'
    check (message_type in ('message','note','system','ai_draft','template')),
  in_reply_to uuid references public.messages(id),
  provider_message_id text,
  provider_metadata_json jsonb not null default '{}'::jsonb,
  status text not null default 'sent'
    check (status in ('draft','queued','sent','delivered','failed','received','read')),
  sent_at timestamptz not null default now(),
  delivered_at timestamptz,
  read_at timestamptz,
  failed_reason text,
  ai_generated boolean not null default false,
  ai_model text,
  ai_provider text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists messages_updated on public.messages;
create trigger messages_updated before update on public.messages
  for each row execute function public.set_updated_at();

create index if not exists idx_messages_workspace_thread
  on public.messages(workspace_id, thread_id, sent_at desc);
create index if not exists idx_messages_provider_id
  on public.messages(workspace_id, provider_message_id)
  where provider_message_id is not null;
create index if not exists idx_messages_status
  on public.messages(workspace_id, status, sent_at desc)
  where deleted_at is null;

alter table public.messages enable row level security;

drop policy if exists "messages read members" on public.messages;
create policy "messages read members"
  on public.messages for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "messages write members" on public.messages;
create policy "messages write members"
  on public.messages for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 5. message_attachments --------------------------------------------------
-- Files are stored directly in Supabase storage buckets (see 0007).
-- `storage_path` is the canonical reference; `external_url` covers links to
-- Google Drive / OneDrive / etc. No separate public.files table exists.
create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  filename text not null,
  mime_type text,
  size_bytes bigint,
  storage_path text,
  external_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_message_attachments_message
  on public.message_attachments(message_id);
create index if not exists idx_message_attachments_workspace
  on public.message_attachments(workspace_id);

alter table public.message_attachments enable row level security;

drop policy if exists "message_attachments read members" on public.message_attachments;
create policy "message_attachments read members"
  on public.message_attachments for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_attachments write members" on public.message_attachments;
create policy "message_attachments write members"
  on public.message_attachments for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 6. read_receipts --------------------------------------------------------
create table if not exists public.read_receipts (
  message_id uuid not null references public.messages(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, profile_id)
);

create index if not exists idx_read_receipts_workspace
  on public.read_receipts(workspace_id);

alter table public.read_receipts enable row level security;

drop policy if exists "read_receipts read members" on public.read_receipts;
create policy "read_receipts read members"
  on public.read_receipts for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "read_receipts insert own" on public.read_receipts;
create policy "read_receipts insert own"
  on public.read_receipts for insert
  with check (
    public.is_workspace_member(workspace_id)
    and profile_id = auth.uid()
  );

-- 7. message_templates ----------------------------------------------------
create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  channel_type text,
  subject text,
  body_text text not null,
  body_html text,
  variables_json jsonb not null default '[]'::jsonb,
  category text,
  is_archived boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, name)
);

drop trigger if exists message_templates_updated on public.message_templates;
create trigger message_templates_updated before update on public.message_templates
  for each row execute function public.set_updated_at();

create index if not exists idx_message_templates_workspace
  on public.message_templates(workspace_id)
  where deleted_at is null;

alter table public.message_templates enable row level security;

drop policy if exists "message_templates read members" on public.message_templates;
create policy "message_templates read members"
  on public.message_templates for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_templates write members" on public.message_templates;
create policy "message_templates write members"
  on public.message_templates for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 8. delivery_logs --------------------------------------------------------
create table if not exists public.delivery_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  provider text not null,
  provider_message_id text,
  event text not null,
  status text,
  http_status integer,
  error_code text,
  error_message text,
  payload_json jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_delivery_logs_workspace
  on public.delivery_logs(workspace_id, occurred_at desc);
create index if not exists idx_delivery_logs_message
  on public.delivery_logs(message_id, occurred_at desc);
create index if not exists idx_delivery_logs_provider_mid
  on public.delivery_logs(provider, provider_message_id)
  where provider_message_id is not null;

alter table public.delivery_logs enable row level security;

drop policy if exists "delivery_logs read members" on public.delivery_logs;
create policy "delivery_logs read members"
  on public.delivery_logs for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "delivery_logs super admin all" on public.delivery_logs;
create policy "delivery_logs super admin all"
  on public.delivery_logs for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 9. webhook_events (idempotent inbound provider events) -----------------
-- workspace_id is nullable because some webhooks arrive before routing.
-- (provider, idempotency_key) is the dedupe unit per provider spec.
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_type text not null,
  idempotency_key text not null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  integration_connection_id uuid references public.integration_connections(id) on delete set null,
  http_method text,
  signature_header text,
  signature_valid boolean,
  payload_json jsonb not null,
  status text not null default 'received'
    check (status in ('received','processing','processed','failed','ignored')),
  attempts integer not null default 0,
  last_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, idempotency_key)
);

create index if not exists idx_webhook_events_provider_status
  on public.webhook_events(provider, status, received_at desc);
create index if not exists idx_webhook_events_workspace
  on public.webhook_events(workspace_id, received_at desc)
  where workspace_id is not null;

alter table public.webhook_events enable row level security;

drop policy if exists "webhook_events super admin only" on public.webhook_events;
create policy "webhook_events super admin only"
  on public.webhook_events for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "webhook_events workspace read" on public.webhook_events;
create policy "webhook_events workspace read"
  on public.webhook_events for select
  using (
    workspace_id is not null
    and public.has_workspace_role(workspace_id, array['owner','admin'])
  );

-- 10. sync_jobs (outbound + scheduled syncs) -----------------------------
create table if not exists public.sync_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_connection_id uuid references public.integration_connections(id) on delete set null,
  provider text not null,
  job_type text not null,
  status text not null default 'queued'
    check (status in ('queued','running','succeeded','failed','partial','cancelled')),
  cursor text,
  records_processed integer not null default 0,
  records_failed integer not null default 0,
  metadata_json jsonb not null default '{}'::jsonb,
  error_message text,
  scheduled_for timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  retry_count integer not null default 0,
  next_retry_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists sync_jobs_updated on public.sync_jobs;
create trigger sync_jobs_updated before update on public.sync_jobs
  for each row execute function public.set_updated_at();

create index if not exists idx_sync_jobs_workspace_status
  on public.sync_jobs(workspace_id, status, scheduled_for);
create index if not exists idx_sync_jobs_due
  on public.sync_jobs(status, next_retry_at)
  where status in ('queued','failed');

alter table public.sync_jobs enable row level security;

drop policy if exists "sync_jobs read members" on public.sync_jobs;
create policy "sync_jobs read members"
  on public.sync_jobs for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "sync_jobs admin write" on public.sync_jobs;
create policy "sync_jobs admin write"
  on public.sync_jobs for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

drop policy if exists "sync_jobs super admin all" on public.sync_jobs;
create policy "sync_jobs super admin all"
  on public.sync_jobs for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 11. message_provider_accounts (provider-level account, e.g. one Gmail
-- inbox or one WhatsApp Business Account that hosts many channels) -------
create table if not exists public.message_provider_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null,
  external_account_id text not null,
  external_account_label text,
  display_name text,
  integration_connection_id uuid references public.integration_connections(id) on delete set null,
  -- e.g. for Meta: list of pages/IG accounts/WA phone numbers tied to this BM.
  scopes_json jsonb not null default '[]'::jsonb,
  metadata_json jsonb not null default '{}'::jsonb,
  status text not null default 'active'
    check (status in ('active','disconnected','expired','error','paused')),
  last_synced_at timestamptz,
  last_error text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider, external_account_id)
);

drop trigger if exists message_provider_accounts_updated on public.message_provider_accounts;
create trigger message_provider_accounts_updated before update on public.message_provider_accounts
  for each row execute function public.set_updated_at();

create index if not exists idx_message_provider_accounts_workspace
  on public.message_provider_accounts(workspace_id, provider);
create index if not exists idx_message_provider_accounts_status
  on public.message_provider_accounts(workspace_id, status);

alter table public.message_provider_accounts enable row level security;

drop policy if exists "message_provider_accounts read admins" on public.message_provider_accounts;
create policy "message_provider_accounts read admins"
  on public.message_provider_accounts for select
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin','manager']
  ));

drop policy if exists "message_provider_accounts write admins" on public.message_provider_accounts;
create policy "message_provider_accounts write admins"
  on public.message_provider_accounts for all
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ))
  with check (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

-- Link message_channels back to a provider account when applicable.
alter table public.message_channels
  add column if not exists provider_account_id uuid
    references public.message_provider_accounts(id) on delete set null;

create index if not exists idx_message_channels_provider_account
  on public.message_channels(provider_account_id)
  where provider_account_id is not null;

-- 12. message_assignments (assignment history — owner-of-record over time) -
create table if not exists public.message_assignments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_by uuid references public.profiles(id) on delete set null,
  reason text,
  unassigned_at timestamptz,
  unassigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_message_assignments_thread
  on public.message_assignments(thread_id, created_at desc);
create index if not exists idx_message_assignments_assignee_open
  on public.message_assignments(workspace_id, assigned_to)
  where unassigned_at is null;

alter table public.message_assignments enable row level security;

drop policy if exists "message_assignments read members" on public.message_assignments;
create policy "message_assignments read members"
  on public.message_assignments for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_assignments write members" on public.message_assignments;
create policy "message_assignments write members"
  on public.message_assignments for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 13. message_ai_drafts (AI-generated drafts pending human review) -------
-- Kept separate from messages so unsent drafts never appear in thread history.
create table if not exists public.message_ai_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  generated_for_profile_id uuid references public.profiles(id) on delete set null,
  body_text text not null,
  body_html text,
  ai_provider text not null,
  ai_model text not null,
  -- Soft reference to ai_usage_events(id). FK added in 0014 (forward-ref order).
  ai_usage_event_id uuid,
  prompt_metadata_json jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending','reviewed','accepted','rejected','expired')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  resulting_message_id uuid references public.messages(id) on delete set null,
  expires_at timestamptz default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists message_ai_drafts_updated on public.message_ai_drafts;
create trigger message_ai_drafts_updated before update on public.message_ai_drafts
  for each row execute function public.set_updated_at();

create index if not exists idx_message_ai_drafts_thread
  on public.message_ai_drafts(thread_id, created_at desc);
create index if not exists idx_message_ai_drafts_pending
  on public.message_ai_drafts(workspace_id, status, created_at desc)
  where status = 'pending';

alter table public.message_ai_drafts enable row level security;

drop policy if exists "message_ai_drafts read members" on public.message_ai_drafts;
create policy "message_ai_drafts read members"
  on public.message_ai_drafts for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_ai_drafts write members" on public.message_ai_drafts;
create policy "message_ai_drafts write members"
  on public.message_ai_drafts for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 14. message_tags + message_thread_tags (labeling) ---------------------
create table if not exists public.message_tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  slug text not null,
  label text not null,
  color text,
  description text,
  is_system boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, slug)
);

drop trigger if exists message_tags_updated on public.message_tags;
create trigger message_tags_updated before update on public.message_tags
  for each row execute function public.set_updated_at();

create index if not exists idx_message_tags_workspace
  on public.message_tags(workspace_id, sort_order);

alter table public.message_tags enable row level security;

drop policy if exists "message_tags read members" on public.message_tags;
create policy "message_tags read members"
  on public.message_tags for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_tags write members" on public.message_tags;
create policy "message_tags write members"
  on public.message_tags for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

create table if not exists public.message_thread_tags (
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  tag_id uuid not null references public.message_tags(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  tagged_by uuid references public.profiles(id),
  tagged_at timestamptz not null default now(),
  primary key (thread_id, tag_id)
);

create index if not exists idx_message_thread_tags_workspace
  on public.message_thread_tags(workspace_id, tag_id);

alter table public.message_thread_tags enable row level security;

drop policy if exists "message_thread_tags read members" on public.message_thread_tags;
create policy "message_thread_tags read members"
  on public.message_thread_tags for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "message_thread_tags write members" on public.message_thread_tags;
create policy "message_thread_tags write members"
  on public.message_thread_tags for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 15. PHI access audit trigger for healthcare channels -------------------
-- Branches by TG_OP to safely handle DELETE (where NEW is NULL).
create or replace function public.audit_healthcare_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_thread_id uuid;
  v_workspace_id uuid;
  v_message_id uuid;
  ch_type text;
begin
  if tg_op = 'DELETE' then
    v_thread_id := old.thread_id;
    v_workspace_id := old.workspace_id;
    v_message_id := old.id;
  else
    v_thread_id := new.thread_id;
    v_workspace_id := new.workspace_id;
    v_message_id := new.id;
  end if;

  select channel_type into ch_type
    from public.message_threads
   where id = v_thread_id;

  if ch_type = 'healthcare' then
    insert into public.audit_logs (workspace_id, actor_id, action, resource, metadata)
    values (
      v_workspace_id,
      auth.uid(),
      tg_op,
      'healthcare_message',
      jsonb_build_object('message_id', v_message_id, 'thread_id', v_thread_id)
    );
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists audit_healthcare_messages on public.messages;
create trigger audit_healthcare_messages
  after insert or update or delete on public.messages
  for each row execute function public.audit_healthcare_message();

-- 16. Realtime publication for inbox live-updates ------------------------
-- Add the high-frequency messaging tables to the supabase_realtime publication
-- so clients can subscribe. Guarded so re-running the migration is safe.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    -- Each ALTER PUBLICATION ADD raises if the table is already a member,
    -- so wrap in a sub-do block per table.
    begin
      execute 'alter publication supabase_realtime add table public.messages';
    exception when duplicate_object then null;
    end;
    begin
      execute 'alter publication supabase_realtime add table public.message_threads';
    exception when duplicate_object then null;
    end;
    begin
      execute 'alter publication supabase_realtime add table public.read_receipts';
    exception when duplicate_object then null;
    end;
    begin
      execute 'alter publication supabase_realtime add table public.message_assignments';
    exception when duplicate_object then null;
    end;
    begin
      execute 'alter publication supabase_realtime add table public.message_ai_drafts';
    exception when duplicate_object then null;
    end;
  end if;
end $$;
