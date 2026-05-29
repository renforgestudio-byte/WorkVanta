-- Harden workspace creation RLS and make the bootstrap RPC run under caller RLS.
--
-- The workspace owner bootstrap needs two things to be true at the same time:
--   1. A user can insert only a workspace owned by auth.uid().
--   2. The first workspace_members row can only be the owner membership for
--      that same user/workspace.
--
-- The RPC below keeps those writes atomic without using the service role and
-- without disabling RLS. It is SECURITY INVOKER, so every write still flows
-- through the table policies defined here and in earlier migrations.

create or replace function public.is_workspace_owner(workspace_uuid uuid)
returns boolean
language plpgsql
security definer
stable
set search_path = public, pg_temp
as $$
declare
  v_found boolean;
begin
  select exists (
    select 1
    from public.workspaces w
    where w.id = workspace_uuid
      and w.owner_id = auth.uid()
  ) into v_found;

  return v_found;
end $$;

revoke all on function public.is_workspace_owner(uuid) from public, anon;
grant execute on function public.is_workspace_owner(uuid) to authenticated;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

drop policy if exists "workspaces read members" on public.workspaces;
create policy "workspaces read members"
  on public.workspaces for select
  to authenticated
  using (owner_id = auth.uid() or public.is_workspace_member(id));

drop policy if exists "workspaces insert owner" on public.workspaces;
create policy "workspaces insert owner"
  on public.workspaces for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "workspaces update admins" on public.workspaces;
create policy "workspaces update admins"
  on public.workspaces for update
  to authenticated
  using (public.can_manage_workspace(id))
  with check (public.can_manage_workspace(id));

drop policy if exists "workspaces delete owner" on public.workspaces;
create policy "workspaces delete owner"
  on public.workspaces for delete
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "members read same workspace" on public.workspace_members;
create policy "members read same workspace"
  on public.workspace_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_workspace_owner(workspace_id)
    or public.is_workspace_member(workspace_id)
  );

drop policy if exists "members insert by admin" on public.workspace_members;
create policy "members insert by admin"
  on public.workspace_members for insert
  to authenticated
  with check (
    public.can_manage_workspace(workspace_id)
    or (
      user_id = auth.uid()
      and role = 'owner'::public.workspace_role
      and invited_by is null
      and public.is_workspace_owner(workspace_id)
    )
  );

drop policy if exists "members update by admin" on public.workspace_members;
create policy "members update by admin"
  on public.workspace_members for update
  to authenticated
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));

drop policy if exists "members delete by admin" on public.workspace_members;
create policy "members delete by admin"
  on public.workspace_members for delete
  to authenticated
  using (public.can_manage_workspace(workspace_id) or user_id = auth.uid());

create or replace function public.create_workspace_with_owner(
  p_name text,
  p_slug text,
  p_industry public.industry,
  p_full_name text,
  p_business_type text default null,
  p_business_phone text default null,
  p_website text default null
)
returns table (workspace_id uuid, workspace_slug text)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(btrim(p_name), '');
  v_slug text := lower(nullif(btrim(p_slug), ''));
  v_full_name text := nullif(btrim(p_full_name), '');
  v_business_type text := nullif(btrim(p_business_type), '');
  v_business_phone text := nullif(btrim(p_business_phone), '');
  v_website text := nullif(btrim(p_website), '');
  v_workspace_id uuid;
  v_pipeline_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if v_name is null or length(v_name) < 2 or length(v_name) > 80 then
    raise exception 'Workspace name must be between 2 and 80 characters'
      using errcode = '22023';
  end if;

  if v_slug is null or length(v_slug) < 3 or length(v_slug) > 64 or v_slug !~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$' then
    raise exception 'Workspace slug is invalid' using errcode = '22023';
  end if;

  if v_full_name is null or length(v_full_name) > 120 then
    raise exception 'Full name is required' using errcode = '22023';
  end if;

  if p_industry = 'other'::public.industry and v_business_type is null then
    raise exception 'Business type is required for other industry'
      using errcode = '22023';
  end if;

  if v_business_phone is not null and length(v_business_phone) > 40 then
    raise exception 'Business phone is too long' using errcode = '22023';
  end if;

  if v_website is not null and length(v_website) > 200 then
    raise exception 'Website is too long' using errcode = '22023';
  end if;

  insert into public.profiles (id, email, full_name)
  values (v_uid, coalesce(auth.jwt() ->> 'email', ''), v_full_name)
  on conflict (id) do update
    set full_name = excluded.full_name,
        updated_at = now();

  insert into public.workspaces (name, slug, industry, owner_id)
  values (v_name, v_slug, p_industry, v_uid)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, v_uid, 'owner');

  insert into public.business_profiles
    (workspace_id, business_name, business_type, business_phone, website)
  values (v_workspace_id, v_name, v_business_type, v_business_phone, v_website);

  insert into public.pipelines (workspace_id, name, is_default)
  values (
    v_workspace_id,
    case p_industry
      when 'real_estate' then 'Real Estate Pipeline'
      when 'contractor' then 'Contractor Pipeline'
      else 'Sales Pipeline'
    end,
    true
  )
  returning id into v_pipeline_id;

  insert into public.pipeline_stages
    (pipeline_id, workspace_id, name, position, win_probability, color)
  select v_pipeline_id, v_workspace_id, s.name, s.position, s.prob, s.color
  from (
    select * from (values
      ('New Lead', 0, 10, '#94A3B8'),
      ('Qualified', 1, 25, '#2563EB'),
      ('Showing Scheduled', 2, 40, '#5B2BFF'),
      ('Offer', 3, 65, '#F59E0B'),
      ('Under Contract', 4, 85, '#16C7D9'),
      ('Closed', 5, 100, '#16A34A')
    ) as t(name, position, prob, color)
    where p_industry = 'real_estate'
    union all
    select * from (values
      ('Field Intake', 0, 10, '#94A3B8'),
      ('Estimate Sent', 1, 30, '#2563EB'),
      ('Proposal Review', 2, 50, '#5B2BFF'),
      ('Contract Signed', 3, 75, '#F59E0B'),
      ('In Production', 4, 90, '#16C7D9'),
      ('Completed', 5, 100, '#16A34A')
    ) as t(name, position, prob, color)
    where p_industry = 'contractor'
    union all
    select * from (values
      ('New', 0, 10, '#94A3B8'),
      ('Qualified', 1, 25, '#2563EB'),
      ('Proposal', 2, 50, '#5B2BFF'),
      ('Negotiation', 3, 75, '#F59E0B'),
      ('Won', 4, 100, '#16A34A')
    ) as t(name, position, prob, color)
    where p_industry not in ('real_estate', 'contractor')
  ) s;

  return query select v_workspace_id, v_slug;
end $$;

revoke all on function public.create_workspace_with_owner(
  text, text, public.industry, text, text, text, text
) from public, anon;

grant execute on function public.create_workspace_with_owner(
  text, text, public.industry, text, text, text, text
) to authenticated;
