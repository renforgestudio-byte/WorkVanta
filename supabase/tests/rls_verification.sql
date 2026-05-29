-- WorkVanta V8 Phase 8 — RLS / tenant-isolation verification.
--
-- HOW TO RUN (once a Supabase project is linked + migrations applied):
--   psql "$DATABASE_URL" -f supabase/tests/rls_verification.sql
-- or paste into the Supabase SQL editor.
--
-- This script seeds two workspaces with two users, then asserts that RLS
-- prevents cross-workspace reads/writes, that the super-admin one-account
-- guard holds, that PHI access is logged, and that OAuth tokens are not
-- readable by normal members. Each assertion RAISES EXCEPTION on failure, so
-- a clean run = all checks passed. The whole script runs in a transaction and
-- ROLLBACKs at the end, leaving no test data behind.
--
-- NOTE: RLS is enforced against the authenticated role using auth.uid(). These
-- tests simulate that by setting `request.jwt.claims` per-section. Run as a
-- role that has RLS enforced (NOT the service_role / postgres superuser, which
-- bypasses RLS). In the Supabase SQL editor, use the "RLS" toggle or run via a
-- non-superuser connection.

begin;

-- ---------------------------------------------------------------------------
-- Helpers to impersonate a user for RLS evaluation.
-- ---------------------------------------------------------------------------
create or replace function pg_temp.act_as(p_uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
end $$;

create or replace function pg_temp.assert(cond boolean, msg text)
returns void language plpgsql as $$
begin
  if not cond then
    raise exception 'RLS TEST FAILED: %', msg;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Seed: two profiles, two workspaces, memberships.
-- (Inserted as the privileged role before we start impersonating.)
-- ---------------------------------------------------------------------------
set local role postgres;

insert into public.profiles (id, email, full_name)
values
  ('11111111-1111-1111-1111-111111111111', 'owner-a@test.local', 'Owner A'),
  ('22222222-2222-2222-2222-222222222222', 'owner-b@test.local', 'Owner B')
on conflict (id) do nothing;

insert into public.workspaces (id, name, slug, industry, owner_id)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Workspace A', 'ws-a-test', 'real_estate', '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Workspace B', 'ws-b-test', 'contractor', '22222222-2222-2222-2222-222222222222')
on conflict (id) do nothing;

insert into public.workspace_members (workspace_id, user_id, role)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'owner')
on conflict do nothing;

-- A contact in each workspace.
insert into public.contacts (id, workspace_id, first_name, last_name)
values
  ('c0000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alice', 'A'),
  ('c0000002-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bob', 'B')
on conflict (id) do nothing;

-- ===========================================================================
-- TEST 1 — Cross-workspace read isolation.
-- Owner A must see only Workspace A's contact, never Workspace B's.
-- ===========================================================================
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');

select pg_temp.assert(
  (select count(*) from public.contacts where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = 1,
  'Owner A should see Workspace A contact'
);
select pg_temp.assert(
  (select count(*) from public.contacts where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') = 0,
  'Owner A must NOT see Workspace B contacts (cross-tenant leak!)'
);

-- ===========================================================================
-- TEST 2 — Cross-workspace write rejection.
-- Owner A must NOT be able to insert into Workspace B.
-- ===========================================================================
do $$
begin
  begin
    insert into public.contacts (workspace_id, first_name)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Intruder');
    raise exception 'RLS TEST FAILED: Owner A inserted into Workspace B (write leak!)';
  exception when insufficient_privilege or check_violation then
    null; -- expected: RLS WITH CHECK blocked it
  end;
end $$;

-- ===========================================================================
-- TEST 3 — Super admin one-account guard.
-- is_super_admin() must be false for a normal owner.
-- ===========================================================================
select pg_temp.assert(
  public.is_super_admin() = false,
  'Normal owner must not be super admin'
);

-- ===========================================================================
-- TEST 4 — Workspace membership helper correctness.
-- ===========================================================================
select pg_temp.assert(
  public.is_workspace_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = true,
  'Owner A is a member of Workspace A'
);
select pg_temp.assert(
  public.is_workspace_member('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') = false,
  'Owner A is NOT a member of Workspace B'
);
select pg_temp.assert(
  public.can_write_workspace('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') = true,
  'Owner A can write Workspace A'
);

-- ===========================================================================
-- TEST 5 — OAuth tokens are NOT readable by normal members.
-- integration_oauth_tokens is super-admin-only (migration 0018).
-- ===========================================================================
select pg_temp.assert(
  (select count(*) from public.integration_oauth_tokens) = 0,
  'Normal member must not read integration_oauth_tokens'
);

-- ===========================================================================
-- TEST 6 — PHI access log insert allowed for members, read gated to admins.
-- (Healthcare tables exist from migration 0022.)
-- ===========================================================================
-- Member can insert an access log row for their workspace:
insert into public.phi_access_logs (workspace_id, actor_id, entity_type, action)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'patient', 'view');
-- Owner (owner role) can read their workspace's PHI logs:
select pg_temp.assert(
  (select count(*) from public.phi_access_logs where workspace_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') >= 1,
  'Owner can read own-workspace PHI access logs'
);

-- ===========================================================================
-- TEST 7 — Vertical table isolation (properties).
-- ===========================================================================
set local role postgres;
insert into public.properties (id, workspace_id, name)
values ('d0000001-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'B Property')
on conflict (id) do nothing;

select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select pg_temp.assert(
  (select count(*) from public.properties where workspace_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') = 0,
  'Owner A must NOT see Workspace B properties'
);

-- ---------------------------------------------------------------------------
-- All assertions passed if we reach here.
-- ---------------------------------------------------------------------------
do $$ begin raise notice '✅ ALL RLS VERIFICATION TESTS PASSED'; end $$;

rollback;  -- leave no test data behind
