-- Atomic workspace bootstrap.
--
-- Creating a workspace is a chicken-and-egg under RLS: the workspaces SELECT
-- policy is `is_workspace_member(id)`, but the owner only becomes a member
-- *after* the workspace row exists. So `INSERT ... RETURNING` (PostgREST's
-- `.select()`) on workspaces fails the SELECT policy on the returned row →
-- "new row violates row-level security policy for table workspaces". The four
-- separate client inserts were also non-atomic (a failure mid-way left an
-- orphan workspace the user couldn't see or retry cleanly).
--
-- This SECURITY DEFINER function performs the entire bootstrap in one
-- transaction. It validates the caller via auth.uid() (a user can only create
-- a workspace owned by themselves) and is granted to `authenticated` only.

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
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_workspace_id uuid;
  v_pipeline_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Profile is normally created by the handle_new_user trigger; ensure it
  -- exists and refresh the display name from onboarding.
  insert into public.profiles (id, email, full_name)
  values (
    v_uid,
    coalesce((select email from auth.users where id = v_uid), ''),
    p_full_name
  )
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.workspaces (name, slug, industry, owner_id)
  values (p_name, p_slug, p_industry, v_uid)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, v_uid, 'owner');

  insert into public.business_profiles
    (workspace_id, business_name, business_type, business_phone, website)
  values (v_workspace_id, p_name, p_business_type, p_business_phone, p_website);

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

  return query select v_workspace_id, p_slug;
end $$;

revoke all on function public.create_workspace_with_owner(
  text, text, public.industry, text, text, text, text
) from public, anon;

grant execute on function public.create_workspace_with_owner(
  text, text, public.industry, text, text, text, text
) to authenticated;
