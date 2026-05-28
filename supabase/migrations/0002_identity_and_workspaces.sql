-- Profiles + Workspaces + Membership
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  phone text,
  timezone text default 'UTC',
  locale text default 'en-US',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles read self" on public.profiles;
create policy "profiles read self"
  on public.profiles for select using (auth.uid() = id);

drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self"
  on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  industry public.industry not null default 'other',
  owner_id uuid not null references public.profiles(id) on delete restrict,
  logo_url text,
  brand_color text,
  billing_customer_id text,
  plan text not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists workspaces_updated on public.workspaces;
create trigger workspaces_updated before update on public.workspaces
  for each row execute function public.set_updated_at();

alter table public.workspaces enable row level security;

-- Members
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.workspace_role not null default 'member',
  invited_by uuid references public.profiles(id),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists idx_members_workspace on public.workspace_members(workspace_id);
create index if not exists idx_members_user on public.workspace_members(user_id);

alter table public.workspace_members enable row level security;

-- Workspace policies (now that members table exists)
drop policy if exists "workspaces read members" on public.workspaces;
create policy "workspaces read members"
  on public.workspaces for select using (public.is_workspace_member(id));

drop policy if exists "workspaces insert owner" on public.workspaces;
create policy "workspaces insert owner"
  on public.workspaces for insert with check (auth.uid() = owner_id);

drop policy if exists "workspaces update admins" on public.workspaces;
create policy "workspaces update admins"
  on public.workspaces for update using (public.can_manage_workspace(id))
  with check (public.can_manage_workspace(id));

drop policy if exists "workspaces delete owner" on public.workspaces;
create policy "workspaces delete owner"
  on public.workspaces for delete using (owner_id = auth.uid());

drop policy if exists "members read same workspace" on public.workspace_members;
create policy "members read same workspace"
  on public.workspace_members for select using (public.is_workspace_member(workspace_id));

drop policy if exists "members insert by admin" on public.workspace_members;
create policy "members insert by admin"
  on public.workspace_members for insert
  with check (
    public.can_manage_workspace(workspace_id)
    or (user_id = auth.uid() and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = auth.uid()
    ))
  );

drop policy if exists "members update by admin" on public.workspace_members;
create policy "members update by admin"
  on public.workspace_members for update
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));

drop policy if exists "members delete by admin" on public.workspace_members;
create policy "members delete by admin"
  on public.workspace_members for delete
  using (public.can_manage_workspace(workspace_id) or user_id = auth.uid());

-- Invitations
create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role public.workspace_role not null default 'member',
  invited_by uuid references public.profiles(id),
  token text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_invitations_workspace on public.workspace_invitations(workspace_id);
alter table public.workspace_invitations enable row level security;

drop policy if exists "invitations read by admin" on public.workspace_invitations;
create policy "invitations read by admin"
  on public.workspace_invitations for select using (public.can_manage_workspace(workspace_id));

drop policy if exists "invitations write by admin" on public.workspace_invitations;
create policy "invitations write by admin"
  on public.workspace_invitations for all
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));

-- Business profiles
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  business_name text,
  business_type text,
  business_phone text,
  business_email text,
  website text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text,
  description text,
  primary_color text,
  secondary_color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists business_profiles_updated on public.business_profiles;
create trigger business_profiles_updated before update on public.business_profiles
  for each row execute function public.set_updated_at();
alter table public.business_profiles enable row level security;

drop policy if exists "biz read members" on public.business_profiles;
create policy "biz read members" on public.business_profiles for select using (public.is_workspace_member(workspace_id));
drop policy if exists "biz write managers" on public.business_profiles;
create policy "biz write managers" on public.business_profiles for all
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));
