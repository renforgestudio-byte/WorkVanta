-- WorkVanta V8 Phase 5 — CRM activities log + referrals.
-- crm_activities: typed touchpoints (call/email/meeting/...) against any CRM
-- record. Distinct from the platform-wide activity_logs (audit-style) and
-- from comments/internal_notes (free text) — these are structured sales
-- activities with outcomes used for reporting + timelines.

create table if not exists public.crm_activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null
    check (entity_type in ('lead','deal','contact','company','client','referral')),
  entity_id uuid not null,
  activity_type text not null
    check (activity_type in ('call','email','meeting','note','task','stage_change','status_change','sms','other')),
  subject text not null,
  body text,
  outcome text,
  occurred_at timestamptz not null default now(),
  duration_minutes integer,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_crm_activities_entity
  on public.crm_activities(workspace_id, entity_type, entity_id, occurred_at desc);
create index if not exists idx_crm_activities_workspace_time
  on public.crm_activities(workspace_id, occurred_at desc);

alter table public.crm_activities enable row level security;

drop policy if exists "crm_activities read members" on public.crm_activities;
create policy "crm_activities read members"
  on public.crm_activities for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "crm_activities write members" on public.crm_activities;
create policy "crm_activities write members"
  on public.crm_activities for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- referrals --------------------------------------------------------------
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  referrer_contact_id uuid references public.contacts(id) on delete set null,
  referrer_name text,
  referred_name text not null,
  referred_email text,
  referred_phone text,
  status text not null default 'new'
    check (status in ('new','contacted','qualified','converted','declined')),
  reward_status text not null default 'pending'
    check (reward_status in ('pending','approved','paid','none')),
  reward_amount numeric(12,2),
  notes text,
  converted_lead_id uuid references public.leads(id) on delete set null,
  converted_client_id uuid references public.clients(id) on delete set null,
  owner_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists referrals_updated on public.referrals;
create trigger referrals_updated before update on public.referrals
  for each row execute function public.set_updated_at();

create index if not exists idx_referrals_workspace_status
  on public.referrals(workspace_id, status)
  where deleted_at is null;

alter table public.referrals enable row level security;

drop policy if exists "referrals read members" on public.referrals;
create policy "referrals read members"
  on public.referrals for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "referrals write members" on public.referrals;
create policy "referrals write members"
  on public.referrals for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));
