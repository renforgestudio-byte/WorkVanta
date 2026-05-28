-- WorkVanta — RBAC formalization + notifications + approvals + audit helper
-- Adds explicit roles/permissions tables (the workspace_role enum stays as the
-- source of truth for membership; these tables describe the permission registry
-- for UI and reporting). Also adds notifications, approvals, and a
-- security-definer helper for writing audit_logs from server actions.

-- 1. roles (system-defined; mirrors workspace_role enum) ------------------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  is_system boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.roles enable row level security;

drop policy if exists "roles read all" on public.roles;
create policy "roles read all"
  on public.roles for select using (true);

drop policy if exists "roles super admin write" on public.roles;
create policy "roles super admin write"
  on public.roles for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 2. permissions (capability registry) ------------------------------------
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  category text,
  created_at timestamptz not null default now()
);

alter table public.permissions enable row level security;

drop policy if exists "permissions read all" on public.permissions;
create policy "permissions read all"
  on public.permissions for select using (true);

drop policy if exists "permissions super admin write" on public.permissions;
create policy "permissions super admin write"
  on public.permissions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. role_permissions -----------------------------------------------------
create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

alter table public.role_permissions enable row level security;

drop policy if exists "role_permissions read all" on public.role_permissions;
create policy "role_permissions read all"
  on public.role_permissions for select using (true);

drop policy if exists "role_permissions super admin write" on public.role_permissions;
create policy "role_permissions super admin write"
  on public.role_permissions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 4. Seed system roles + permissions --------------------------------------
insert into public.roles (slug, name, description, sort_order) values
  ('owner',   'Owner',   'Full access; only role that can delete workspace', 1),
  ('admin',   'Admin',   'Full operational access excluding workspace deletion', 2),
  ('manager', 'Manager', 'Manage team, integrations, and operational records', 3),
  ('member',  'Member',  'Create and edit records', 4),
  ('viewer',  'Viewer',  'Read-only access', 5)
on conflict (slug) do nothing;

insert into public.permissions (key, name, category) values
  ('workspace.update',         'Update workspace settings',     'workspace'),
  ('workspace.delete',         'Delete workspace',              'workspace'),
  ('members.invite',           'Invite team members',           'members'),
  ('members.update_role',      'Change member role',            'members'),
  ('members.remove',           'Remove members',                'members'),
  ('billing.read',             'View billing',                  'billing'),
  ('billing.manage',           'Manage billing and subscription','billing'),
  ('integrations.connect',     'Connect integrations',          'integrations'),
  ('integrations.disconnect',  'Disconnect integrations',       'integrations'),
  ('records.create',           'Create records',                'records'),
  ('records.update',           'Update records',                'records'),
  ('records.delete',           'Delete records',                'records'),
  ('records.import',           'Import records (bulk)',         'records'),
  ('records.export',           'Export records',                'records'),
  ('automations.manage',       'Create/edit automations',       'automations'),
  ('audit.read',               'View audit logs',               'security')
on conflict (key) do nothing;

-- Owner: everything
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  cross join public.permissions p
 where r.slug = 'owner'
on conflict do nothing;

-- Admin: everything except workspace.delete
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  cross join public.permissions p
 where r.slug = 'admin'
   and p.key <> 'workspace.delete'
on conflict do nothing;

-- Manager: ops + integrations + records + automations + audit read + billing read
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  cross join public.permissions p
 where r.slug = 'manager'
   and p.key in (
     'members.invite','members.update_role',
     'integrations.connect','integrations.disconnect',
     'records.create','records.update','records.delete',
     'records.import','records.export',
     'automations.manage','audit.read','billing.read'
   )
on conflict do nothing;

-- Member: create/update/export records and run automations
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
  from public.roles r
  cross join public.permissions p
 where r.slug = 'member'
   and p.key in (
     'records.create','records.update','records.export','automations.manage'
   )
on conflict do nothing;

-- Viewer: no permissions; read access enforced via membership in RLS

-- 5. notifications --------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  title text not null,
  body text,
  category text not null default 'system',
  priority text not null default 'normal',
  link_url text,
  read_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient
  on public.notifications(recipient_id, created_at desc);
create index if not exists idx_notifications_workspace
  on public.notifications(workspace_id);
create index if not exists idx_notifications_unread
  on public.notifications(recipient_id)
  where read_at is null and archived_at is null;

alter table public.notifications enable row level security;

drop policy if exists "notifications read own" on public.notifications;
create policy "notifications read own"
  on public.notifications for select
  using (recipient_id = auth.uid());

drop policy if exists "notifications update own" on public.notifications;
create policy "notifications update own"
  on public.notifications for update
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

drop policy if exists "notifications insert by members" on public.notifications;
create policy "notifications insert by members"
  on public.notifications for insert
  with check (
    workspace_id is null
    or public.is_workspace_member(workspace_id)
  );

drop policy if exists "notifications super admin all" on public.notifications;
create policy "notifications super admin all"
  on public.notifications for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 6. approvals (cross-module approval queue) ------------------------------
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  requested_by uuid not null references public.profiles(id),
  assigned_to uuid references public.profiles(id),
  status text not null default 'pending',
  notes text,
  decided_at timestamptz,
  decided_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists approvals_updated on public.approvals;
create trigger approvals_updated before update on public.approvals
  for each row execute function public.set_updated_at();

create index if not exists idx_approvals_workspace on public.approvals(workspace_id);
create index if not exists idx_approvals_status
  on public.approvals(workspace_id, status);

alter table public.approvals enable row level security;

drop policy if exists "approvals read members" on public.approvals;
create policy "approvals read members"
  on public.approvals for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "approvals write members" on public.approvals;
create policy "approvals write members"
  on public.approvals for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 7. Audit log write helper -----------------------------------------------
-- Existing audit_logs schema (from 0006):
--   id, workspace_id, actor_id, action, resource, ip_address, user_agent, metadata, created_at
-- This helper packs entity refs and diffs into `metadata` for callers.
create or replace function public.log_audit(
  p_workspace_id uuid,
  p_action text,
  p_resource text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (workspace_id, actor_id, action, resource, metadata)
  values (p_workspace_id, auth.uid(), p_action, p_resource, coalesce(p_metadata, '{}'::jsonb));
end $$;
