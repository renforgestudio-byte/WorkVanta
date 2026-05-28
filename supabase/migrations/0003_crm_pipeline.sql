-- CRM: companies, contacts, clients, leads, pipelines, deals

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  industry text,
  website text,
  phone text,
  email text,
  address text,
  city text,
  state text,
  country text,
  size text,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_companies_workspace on public.companies(workspace_id);
drop trigger if exists companies_updated on public.companies;
create trigger companies_updated before update on public.companies for each row execute function public.set_updated_at();
alter table public.companies enable row level security;

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  first_name text,
  last_name text,
  email text,
  phone text,
  title text,
  source text,
  tags text[] default '{}'::text[],
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_contacts_workspace on public.contacts(workspace_id);
create index if not exists idx_contacts_company on public.contacts(company_id);
drop trigger if exists contacts_updated on public.contacts;
create trigger contacts_updated before update on public.contacts for each row execute function public.set_updated_at();
alter table public.contacts enable row level security;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  primary_contact_id uuid references public.contacts(id) on delete set null,
  name text not null,
  status text default 'active',
  health text default 'good',
  account_value numeric(14,2) default 0,
  renewal_date date,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_clients_workspace on public.clients(workspace_id);
drop trigger if exists clients_updated on public.clients;
create trigger clients_updated before update on public.clients for each row execute function public.set_updated_at();
alter table public.clients enable row level security;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  source text,
  status public.lead_status not null default 'new',
  score integer default 0,
  estimated_value numeric(14,2) default 0,
  assigned_to uuid references public.profiles(id),
  notes text,
  converted_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_leads_workspace on public.leads(workspace_id);
create index if not exists idx_leads_assigned on public.leads(assigned_to);
drop trigger if exists leads_updated on public.leads;
create trigger leads_updated before update on public.leads for each row execute function public.set_updated_at();
alter table public.leads enable row level security;

create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  is_default boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_pipelines_workspace on public.pipelines(workspace_id);
drop trigger if exists pipelines_updated on public.pipelines;
create trigger pipelines_updated before update on public.pipelines for each row execute function public.set_updated_at();
alter table public.pipelines enable row level security;

create table if not exists public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  win_probability integer default 0,
  color text,
  created_at timestamptz not null default now()
);
create index if not exists idx_stages_pipeline on public.pipeline_stages(pipeline_id);
alter table public.pipeline_stages enable row level security;

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  pipeline_id uuid references public.pipelines(id) on delete set null,
  stage_id uuid references public.pipeline_stages(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  company_id uuid references public.companies(id) on delete set null,
  title text not null,
  value numeric(14,2) default 0,
  currency text default 'USD',
  status public.deal_status not null default 'open',
  expected_close_date date,
  owner_id uuid references public.profiles(id),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_deals_workspace on public.deals(workspace_id);
create index if not exists idx_deals_stage on public.deals(stage_id);
drop trigger if exists deals_updated on public.deals;
create trigger deals_updated before update on public.deals for each row execute function public.set_updated_at();
alter table public.deals enable row level security;

-- RLS for CRM tables (uniform pattern)
do $$
declare t text;
begin
  foreach t in array array[
    'companies','contacts','clients','leads','pipelines','pipeline_stages','deals'
  ]
  loop
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);

    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;
