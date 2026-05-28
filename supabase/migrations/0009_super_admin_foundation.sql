-- WorkVanta — Super Admin foundation
-- Adds the single-account Super Admin model.
-- A user is super admin iff `profiles.is_super_admin = true`.
-- The application also validates against SUPER_ADMIN_EMAIL in code (defense in depth).
-- Direct UPDATE of `is_super_admin` from a user session is blocked by trigger;
-- elevation only happens via the security-definer `seed_super_admin()` function.

alter table public.profiles
  add column if not exists is_super_admin boolean not null default false;

create index if not exists idx_profiles_super_admin
  on public.profiles(is_super_admin)
  where is_super_admin = true;

-- Helper used by RLS policies on platform-scoped tables.
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_super_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- Idempotent bootstrap. Refuses to add a second super admin while one exists.
-- Intended to be called from a server action that verifies SUPER_ADMIN_EMAIL
-- matches the caller's email before invoking.
create or replace function public.seed_super_admin(target_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_other_count integer;
begin
  if target_email is null or length(btrim(target_email)) = 0 then
    raise exception 'target_email is required';
  end if;

  select count(*) into v_other_count
    from public.profiles
    where is_super_admin = true
      and email <> target_email;

  if v_other_count > 0 then
    raise exception 'Another super admin already exists; refusing to add a second';
  end if;

  update public.profiles
     set is_super_admin = true
   where email = target_email;
end $$;

-- Guard: block self-elevation. RLS already restricts profile UPDATE to the row
-- owner; this trigger additionally blocks the `is_super_admin` field unless the
-- caller is the service role (used by the security-definer functions above).
create or replace function public.prevent_super_admin_self_elevation()
returns trigger
language plpgsql
as $$
begin
  if (new.is_super_admin is distinct from old.is_super_admin) then
    if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
      raise exception 'is_super_admin cannot be modified through a user session';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists prevent_super_admin_self_elevation on public.profiles;
create trigger prevent_super_admin_self_elevation
  before update on public.profiles
  for each row execute function public.prevent_super_admin_self_elevation();
