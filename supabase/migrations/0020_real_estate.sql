-- WorkVanta V8 Phase 6 — Real Estate vertical.
-- properties → units → leases → tenants; plus rent_payments, maintenance_requests,
-- showings, and property_transactions. All workspace-scoped with the uniform
-- member-read / can_write-write RLS pattern.

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  property_type text not null default 'residential'
    check (property_type in ('residential','commercial','multi_family','land','mixed_use')),
  status text not null default 'active'
    check (status in ('active','listed','under_contract','sold','off_market','archived')),
  address text,
  city text,
  state text,
  postal_code text,
  country text,
  beds integer,
  baths numeric(4,1),
  square_feet integer,
  year_built integer,
  list_price numeric(14,2),
  market_value numeric(14,2),
  owner_contact_id uuid references public.contacts(id) on delete set null,
  manager_id uuid references public.profiles(id) on delete set null,
  notes text,
  cover_image_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  unit_number text not null,
  status text not null default 'vacant'
    check (status in ('vacant','occupied','maintenance','unavailable')),
  beds integer,
  baths numeric(4,1),
  square_feet integer,
  market_rent numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  status text not null default 'active'
    check (status in ('prospective','active','past','evicted')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.leases (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  status text not null default 'active'
    check (status in ('draft','active','expired','terminated','renewed')),
  start_date date,
  end_date date,
  monthly_rent numeric(12,2) not null default 0,
  deposit numeric(12,2) default 0,
  rent_due_day integer default 1,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.rent_payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lease_id uuid references public.leases(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete set null,
  amount numeric(12,2) not null default 0,
  due_date date not null,
  paid_date date,
  status text not null default 'due'
    check (status in ('due','paid','partial','late','waived')),
  method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  title text not null,
  description text,
  priority text not null default 'normal'
    check (priority in ('low','normal','high','emergency')),
  status text not null default 'open'
    check (status in ('open','assigned','in_progress','on_hold','completed','cancelled')),
  assigned_to uuid references public.profiles(id) on delete set null,
  cost numeric(12,2),
  reported_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.showings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  agent_id uuid references public.profiles(id) on delete set null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled','completed','cancelled','no_show')),
  feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  transaction_type text not null default 'sale'
    check (transaction_type in ('sale','purchase','lease_signing','refinance')),
  status text not null default 'pending'
    check (status in ('pending','under_contract','closing','closed','fell_through')),
  buyer_contact_id uuid references public.contacts(id) on delete set null,
  seller_contact_id uuid references public.contacts(id) on delete set null,
  agent_id uuid references public.profiles(id) on delete set null,
  amount numeric(14,2),
  commission_amount numeric(14,2),
  expected_close_date date,
  closed_date date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Triggers + indexes + RLS (uniform pattern).
do $$
declare t text;
begin
  foreach t in array array[
    'properties','units','tenants','leases','rent_payments',
    'maintenance_requests','showings','property_transactions'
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

create index if not exists idx_units_property on public.units(property_id);
create index if not exists idx_leases_property on public.leases(property_id);
create index if not exists idx_rent_payments_lease on public.rent_payments(lease_id, due_date desc);
create index if not exists idx_maintenance_property_status on public.maintenance_requests(workspace_id, status);
