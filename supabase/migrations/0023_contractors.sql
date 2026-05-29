-- WorkVanta V8 Phase 6 — Contractors / Field Service vertical.
-- projects, estimates, work_orders, field_jobs, safety_incidents, inspections,
-- inventory_items, purchase_orders, vendors. Workspace-scoped, uniform RLS.

create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  trade text,
  email text,
  phone text,
  status text not null default 'active' check (status in ('active','inactive','preferred','blocked')),
  rating numeric(2,1),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  client_id uuid references public.clients(id) on delete set null,
  status text not null default 'planning'
    check (status in ('planning','active','on_hold','completed','cancelled')),
  budget numeric(14,2),
  start_date date,
  due_date date,
  progress integer not null default 0,
  manager_id uuid references public.profiles(id) on delete set null,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.estimates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  number text not null,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft','sent','accepted','declined','expired')),
  amount numeric(14,2) not null default 0,
  valid_until date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, number)
);

create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  number text,
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  title text not null,
  description text,
  status text not null default 'open'
    check (status in ('open','scheduled','in_progress','completed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  assigned_to uuid references public.profiles(id) on delete set null,
  scheduled_at timestamptz,
  completed_at timestamptz,
  cost numeric(14,2),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.field_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  work_order_id uuid references public.work_orders(id) on delete set null,
  title text not null,
  status text not null default 'scheduled'
    check (status in ('scheduled','dispatched','on_site','completed','cancelled')),
  technician_id uuid references public.profiles(id) on delete set null,
  scheduled_at timestamptz,
  arrived_at timestamptz,
  completed_at timestamptz,
  location text,
  gps_lat numeric(9,6),
  gps_lng numeric(9,6),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.safety_incidents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  severity text not null default 'minor' check (severity in ('near_miss','minor','moderate','major','critical')),
  status text not null default 'open' check (status in ('open','investigating','resolved','reported')),
  description text,
  occurred_at timestamptz not null default now(),
  reported_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  inspection_type text not null default 'general',
  status text not null default 'scheduled'
    check (status in ('scheduled','passed','failed','needs_followup')),
  inspector text,
  scheduled_at timestamptz,
  result_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  sku text,
  name text not null,
  category text,
  quantity numeric(12,2) not null default 0,
  unit text default 'each',
  reorder_point numeric(12,2),
  unit_cost numeric(12,2),
  location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  number text,
  vendor_id uuid references public.vendors(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft','submitted','approved','received','cancelled')),
  total numeric(14,2) not null default 0,
  expected_date date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array[
    'vendors','projects','estimates','work_orders','field_jobs',
    'safety_incidents','inspections','inventory_items','purchase_orders'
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
