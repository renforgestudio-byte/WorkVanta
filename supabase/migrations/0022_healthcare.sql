-- WorkVanta V8 Phase 6 — Healthcare / Home Care vertical (PHI-bearing).
--
-- COMPLIANCE NOTE: these tables store Protected Health Information. They are
-- gated in the app behind the `healthcare_module` feature flag AND must not be
-- enabled for a tenant in production until a BAA is signed with the
-- infrastructure + AI providers. Every PHI read is logged to phi_access_logs.
-- RLS restricts access to workspace members with the appropriate role.

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  mrn text,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  sex text,
  email text,
  phone text,
  address text,
  status text not null default 'active'
    check (status in ('active','inactive','discharged','deceased')),
  primary_provider_id uuid,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  credentials text,
  specialty text,
  npi text,
  email text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete cascade,
  provider_id uuid references public.providers(id) on delete set null,
  scheduled_at timestamptz not null,
  duration_minutes integer default 30,
  appointment_type text default 'visit',
  status text not null default 'scheduled'
    check (status in ('scheduled','confirmed','checked_in','completed','cancelled','no_show')),
  location text,
  reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  provider_id uuid references public.providers(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  encounter_type text default 'office_visit',
  status text not null default 'open'
    check (status in ('open','signed','amended','cancelled')),
  chief_complaint text,
  subjective text,
  objective text,
  assessment text,
  plan text,
  occurred_at timestamptz not null default now(),
  signed_at timestamptz,
  signed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.care_plans (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  title text not null,
  status text not null default 'active'
    check (status in ('draft','active','on_hold','completed','cancelled')),
  goals text,
  start_date date,
  review_date date,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lab_results (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  panel_name text not null,
  status text not null default 'pending'
    check (status in ('ordered','pending','resulted','reviewed','abnormal')),
  result_value text,
  reference_range text,
  collected_at timestamptz,
  resulted_at timestamptz,
  result_file_id uuid references public.files(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  provider_id uuid references public.providers(id) on delete set null,
  medication text not null,
  dosage text,
  frequency text,
  quantity integer,
  refills integer default 0,
  status text not null default 'active'
    check (status in ('active','filled','discontinued','expired')),
  prescribed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- phi_access_logs: append-only audit of who read which patient record.
create table if not exists public.phi_access_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null default 'view',
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists idx_phi_access_patient on public.phi_access_logs(workspace_id, patient_id, created_at desc);

-- Triggers + indexes + RLS.
do $$
declare t text;
begin
  foreach t in array array[
    'patients','providers','appointments','encounters',
    'care_plans','lab_results','prescriptions'
  ]
  loop
    execute format('drop trigger if exists %1$s_updated on public.%1$s', t);
    execute format('create trigger %1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
    execute format('create index if not exists idx_%1$s_workspace on public.%1$s(workspace_id)', t);
    execute format('alter table public.%1$s enable row level security', t);
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);
    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;

create index if not exists idx_appointments_patient on public.appointments(patient_id, scheduled_at desc);
create index if not exists idx_encounters_patient on public.encounters(patient_id, occurred_at desc);

alter table public.phi_access_logs enable row level security;
drop policy if exists "phi_access read admins" on public.phi_access_logs;
create policy "phi_access read admins"
  on public.phi_access_logs for select
  using (public.has_workspace_role(workspace_id, array['owner','admin']));
drop policy if exists "phi_access insert members" on public.phi_access_logs;
create policy "phi_access insert members"
  on public.phi_access_logs for insert
  with check (public.is_workspace_member(workspace_id));
