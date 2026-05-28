-- SOPs, Documents, Brand Studio, Creative Studio

create table if not exists public.sops (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  category text,
  status text not null default 'draft',
  version integer default 1,
  owner_id uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_sops_workspace on public.sops(workspace_id);
drop trigger if exists sops_updated on public.sops;
create trigger sops_updated before update on public.sops for each row execute function public.set_updated_at();
alter table public.sops enable row level security;

create table if not exists public.sop_steps (
  id uuid primary key default gen_random_uuid(),
  sop_id uuid not null references public.sops(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  position integer not null,
  title text not null,
  description text,
  required boolean default true,
  estimated_minutes integer,
  created_at timestamptz not null default now()
);
create index if not exists idx_sop_steps_sop on public.sop_steps(sop_id);
alter table public.sop_steps enable row level security;

create table if not exists public.sop_instances (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  sop_id uuid not null references public.sops(id) on delete cascade,
  assigned_to uuid references public.profiles(id),
  related_deal_id uuid references public.deals(id) on delete set null,
  related_client_id uuid references public.clients(id) on delete set null,
  status text not null default 'in_progress',
  started_at timestamptz default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_sop_inst_workspace on public.sop_instances(workspace_id);
drop trigger if exists sop_inst_updated on public.sop_instances;
create trigger sop_inst_updated before update on public.sop_instances for each row execute function public.set_updated_at();
alter table public.sop_instances enable row level security;

create table if not exists public.sop_instance_steps (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references public.sop_instances(id) on delete cascade,
  step_id uuid not null references public.sop_steps(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  completed boolean default false,
  completed_at timestamptz,
  completed_by uuid references public.profiles(id),
  notes text
);
create index if not exists idx_sop_inst_steps_inst on public.sop_instance_steps(instance_id);
alter table public.sop_instance_steps enable row level security;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  storage_bucket text not null default 'documents',
  storage_path text,
  mime_type text,
  size_bytes bigint,
  folder text,
  tags text[] default '{}'::text[],
  related_contact_id uuid references public.contacts(id) on delete set null,
  related_deal_id uuid references public.deals(id) on delete set null,
  related_client_id uuid references public.clients(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_documents_workspace on public.documents(workspace_id);
drop trigger if exists documents_updated on public.documents;
create trigger documents_updated before update on public.documents for each row execute function public.set_updated_at();
alter table public.documents enable row level security;

-- Brand profiles + assets
create table if not exists public.brand_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  brand_name text,
  tagline text,
  mission text,
  voice text,
  tone text,
  primary_color text,
  secondary_color text,
  accent_color text,
  primary_font text,
  secondary_font text,
  scan_url text,
  last_scanned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists brand_updated on public.brand_profiles;
create trigger brand_updated before update on public.brand_profiles for each row execute function public.set_updated_at();
alter table public.brand_profiles enable row level security;

create table if not exists public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  asset_type text not null,
  name text not null,
  storage_path text,
  mime_type text,
  primary_logo boolean default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_brand_assets_workspace on public.brand_assets(workspace_id);
alter table public.brand_assets enable row level security;

create table if not exists public.creative_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  template_type text,
  preview_url text,
  config jsonb default '{}'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_creative_t_workspace on public.creative_templates(workspace_id);
drop trigger if exists creative_t_updated on public.creative_templates;
create trigger creative_t_updated before update on public.creative_templates for each row execute function public.set_updated_at();
alter table public.creative_templates enable row level security;

create table if not exists public.creative_projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  template_id uuid references public.creative_templates(id) on delete set null,
  name text not null,
  status text default 'draft',
  config jsonb default '{}'::jsonb,
  preview_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_creative_p_workspace on public.creative_projects(workspace_id);
drop trigger if exists creative_p_updated on public.creative_projects;
create trigger creative_p_updated before update on public.creative_projects for each row execute function public.set_updated_at();
alter table public.creative_projects enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'sops','sop_steps','sop_instances','sop_instance_steps','documents',
    'brand_profiles','brand_assets','creative_templates','creative_projects'
  ]
  loop
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);

    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;
