-- WorkVanta V8 Phase 1 — Generic file system + attachments + external file
-- references (for Google Drive / OneDrive / etc.) + per-record attachment
-- linking. The `documents` table from migration 0005 remains the user-facing
-- Documents module; this set is the lower-level platform layer used by every
-- module that needs file uploads (CRM notes, tasks, healthcare records,
-- messages, finance receipts, etc.).

-- 1. files (generic workspace-scoped blob) -------------------------------
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  storage_bucket text not null,
  storage_path text not null,
  checksum_sha256 text,
  status text not null default 'ready'
    check (status in ('uploading','ready','quarantined','deleted')),
  folder text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (storage_bucket, storage_path)
);

drop trigger if exists files_updated on public.files;
create trigger files_updated before update on public.files
  for each row execute function public.set_updated_at();

create index if not exists idx_files_workspace
  on public.files(workspace_id)
  where deleted_at is null;
create index if not exists idx_files_owner
  on public.files(owner_id)
  where deleted_at is null;

alter table public.files enable row level security;

drop policy if exists "files read members" on public.files;
create policy "files read members"
  on public.files for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "files write members" on public.files;
create policy "files write members"
  on public.files for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 2. file_versions ---------------------------------------------------------
create table if not exists public.file_versions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  version integer not null,
  storage_bucket text not null,
  storage_path text not null,
  size_bytes bigint not null default 0,
  checksum_sha256 text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (file_id, version)
);

create index if not exists idx_file_versions_file
  on public.file_versions(file_id, version desc);

alter table public.file_versions enable row level security;

drop policy if exists "file_versions read members" on public.file_versions;
create policy "file_versions read members"
  on public.file_versions for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "file_versions write members" on public.file_versions;
create policy "file_versions write members"
  on public.file_versions for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 3. file_permissions (per-principal ACL on top of workspace RLS) ----------
create table if not exists public.file_permissions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  principal_type text not null
    check (principal_type in ('user','role','workspace')),
  principal_id text not null,
  access text not null default 'view'
    check (access in ('view','edit','owner')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (file_id, principal_type, principal_id)
);

create index if not exists idx_file_permissions_file
  on public.file_permissions(file_id);
create index if not exists idx_file_permissions_principal
  on public.file_permissions(principal_type, principal_id);

alter table public.file_permissions enable row level security;

drop policy if exists "file_permissions read members" on public.file_permissions;
create policy "file_permissions read members"
  on public.file_permissions for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "file_permissions write admins" on public.file_permissions;
create policy "file_permissions write admins"
  on public.file_permissions for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 4. file_links (link a file to one or many records) ----------------------
create table if not exists public.file_links (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.files(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  link_type text not null default 'attachment'
    check (link_type in ('attachment','reference','cover','avatar')),
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (file_id, entity_type, entity_id, link_type)
);

create index if not exists idx_file_links_entity
  on public.file_links(entity_type, entity_id);
create index if not exists idx_file_links_file
  on public.file_links(file_id);

alter table public.file_links enable row level security;

drop policy if exists "file_links read members" on public.file_links;
create policy "file_links read members"
  on public.file_links for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "file_links write members" on public.file_links;
create policy "file_links write members"
  on public.file_links for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 5. file_activity_logs ---------------------------------------------------
create table if not exists public.file_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  file_id uuid not null references public.files(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  ip_address text,
  user_agent text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_file_activity_file_time
  on public.file_activity_logs(file_id, created_at desc);
create index if not exists idx_file_activity_workspace
  on public.file_activity_logs(workspace_id, created_at desc);

alter table public.file_activity_logs enable row level security;

drop policy if exists "file_activity read admins" on public.file_activity_logs;
create policy "file_activity read admins"
  on public.file_activity_logs for select
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

drop policy if exists "file_activity insert members" on public.file_activity_logs;
create policy "file_activity insert members"
  on public.file_activity_logs for insert
  with check (public.is_workspace_member(workspace_id));

-- 6. external_file_references (Drive / OneDrive / Dropbox / etc.) --------
create table if not exists public.external_file_references (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null,
  integration_connection_id uuid references public.integration_connections(id) on delete set null,
  external_id text not null,
  external_url text,
  name text not null,
  mime_type text,
  size_bytes bigint,
  thumbnail_url text,
  owner_email text,
  metadata_json jsonb not null default '{}'::jsonb,
  linked_entity_type text,
  linked_entity_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider, external_id)
);

drop trigger if exists external_file_references_updated on public.external_file_references;
create trigger external_file_references_updated before update on public.external_file_references
  for each row execute function public.set_updated_at();

create index if not exists idx_external_files_workspace
  on public.external_file_references(workspace_id);
create index if not exists idx_external_files_linked_entity
  on public.external_file_references(linked_entity_type, linked_entity_id)
  where linked_entity_id is not null;

alter table public.external_file_references enable row level security;

drop policy if exists "external_files read members" on public.external_file_references;
create policy "external_files read members"
  on public.external_file_references for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "external_files write members" on public.external_file_references;
create policy "external_files write members"
  on public.external_file_references for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 7. record_attachments (denormalized lookup, optional convenience) -------
-- Many modules want a single fast query "give me everything attached to this
-- record" without joining files + external_file_references + file_links.
-- Insert from triggers later when traffic patterns demand; the table is here
-- so the FK can be added before Phase 6 vertical modules go live.
create table if not exists public.record_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  file_id uuid references public.files(id) on delete cascade,
  external_file_id uuid references public.external_file_references(id) on delete cascade,
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (file_id is not null and external_file_id is null)
    or (file_id is null and external_file_id is not null)
  )
);

create index if not exists idx_record_attachments_entity
  on public.record_attachments(entity_type, entity_id);

alter table public.record_attachments enable row level security;

drop policy if exists "record_attachments read members" on public.record_attachments;
create policy "record_attachments read members"
  on public.record_attachments for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "record_attachments write members" on public.record_attachments;
create policy "record_attachments write members"
  on public.record_attachments for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));
