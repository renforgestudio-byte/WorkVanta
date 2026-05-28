-- WorkVanta — Extensions + RLS helpers
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- Enums
do $$ begin
  create type public.workspace_role as enum ('owner','admin','manager','member','viewer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.industry as enum ('real_estate','contractor','local_business','healthcare','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('todo','in_progress','in_review','completed','blocked','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_priority as enum ('low','medium','high','urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.deal_status as enum ('open','won','lost','on_hold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_status as enum ('new','contacted','qualified','unqualified','converted');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.integration_status as enum ('not_connected','connected','requires_setup','error','disabled');
exception when duplicate_object then null; end $$;

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Membership check (used by all RLS policies).
-- NOTE: declared as plpgsql (not sql) so the function body is NOT validated
-- at CREATE time. This lets 0001 apply cleanly before 0002 creates the
-- workspace_members table. plpgsql resolves identifiers at call time.
create or replace function public.is_workspace_member(workspace_uuid uuid)
returns boolean
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_found boolean;
begin
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = workspace_uuid
      and wm.user_id = auth.uid()
  ) into v_found;
  return v_found;
end $$;

create or replace function public.has_workspace_role(workspace_uuid uuid, allowed_roles text[])
returns boolean
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_found boolean;
begin
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = workspace_uuid
      and wm.user_id = auth.uid()
      and wm.role::text = any(allowed_roles)
  ) into v_found;
  return v_found;
end $$;

-- Convenience role-set checks
create or replace function public.can_manage_workspace(workspace_uuid uuid)
returns boolean language plpgsql security definer stable set search_path = public as $$
begin
  return public.has_workspace_role(workspace_uuid, array['owner','admin']);
end $$;

create or replace function public.can_write_workspace(workspace_uuid uuid)
returns boolean language plpgsql security definer stable set search_path = public as $$
begin
  return public.has_workspace_role(workspace_uuid, array['owner','admin','manager','member']);
end $$;
