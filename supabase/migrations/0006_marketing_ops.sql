-- Campaigns, Inbox, Automations, Integrations, AI, Activity, Billing

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  channel text not null default 'email',
  status text default 'draft',
  audience_filter jsonb default '{}'::jsonb,
  scheduled_at timestamptz,
  launched_at timestamptz,
  metrics jsonb default '{}'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_campaigns_workspace on public.campaigns(workspace_id);
drop trigger if exists campaigns_updated on public.campaigns;
create trigger campaigns_updated before update on public.campaigns for each row execute function public.set_updated_at();
alter table public.campaigns enable row level security;

create table if not exists public.inbox_threads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel text not null,
  external_thread_id text,
  subject text,
  contact_id uuid references public.contacts(id) on delete set null,
  status text default 'open',
  assigned_to uuid references public.profiles(id),
  last_message_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_threads_workspace on public.inbox_threads(workspace_id);
drop trigger if exists threads_updated on public.inbox_threads;
create trigger threads_updated before update on public.inbox_threads for each row execute function public.set_updated_at();
alter table public.inbox_threads enable row level security;

create table if not exists public.inbox_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  thread_id uuid not null references public.inbox_threads(id) on delete cascade,
  direction text not null,
  from_address text,
  to_address text,
  body text,
  sent_at timestamptz default now()
);
create index if not exists idx_messages_thread on public.inbox_messages(thread_id);
alter table public.inbox_messages enable row level security;

create table if not exists public.automation_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  trigger_type text not null,
  trigger_config jsonb default '{}'::jsonb,
  actions jsonb default '[]'::jsonb,
  enabled boolean default true,
  last_run_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_automations_workspace on public.automation_rules(workspace_id);
drop trigger if exists automations_updated on public.automation_rules;
create trigger automations_updated before update on public.automation_rules for each row execute function public.set_updated_at();
alter table public.automation_rules enable row level security;

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  rule_id uuid references public.automation_rules(id) on delete cascade,
  triggered_at timestamptz default now(),
  status text default 'pending',
  payload jsonb,
  error text
);
create index if not exists idx_auto_logs_rule on public.automation_logs(rule_id);
alter table public.automation_logs enable row level security;

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  provider text not null unique,
  name text not null,
  category text not null,
  description text,
  logo_url text,
  oauth_required boolean default true,
  status public.integration_status not null default 'requires_setup'
);

create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid not null references public.integrations(id) on delete cascade,
  status public.integration_status not null default 'not_connected',
  external_account_label text,
  scopes text[] default '{}'::text[],
  metadata jsonb default '{}'::jsonb,
  last_sync_at timestamptz,
  last_error text,
  connected_by uuid references public.profiles(id),
  connected_at timestamptz default now(),
  unique (workspace_id, integration_id)
);
create index if not exists idx_ic_workspace on public.integration_connections(workspace_id);
alter table public.integration_connections enable row level security;

create table if not exists public.ai_provider_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  provider text,
  model text,
  has_api_key boolean default false,
  monthly_budget_usd numeric(10,2),
  updated_at timestamptz default now()
);
alter table public.ai_provider_settings enable row level security;

create table if not exists public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references public.profiles(id),
  feature text not null,
  prompt text,
  response text,
  tokens_in integer default 0,
  tokens_out integer default 0,
  cost_usd numeric(10,4) default 0,
  created_at timestamptz default now()
);
create index if not exists idx_air_workspace on public.ai_requests(workspace_id);
alter table public.ai_requests enable row level security;

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_activity_workspace on public.activity_logs(workspace_id);
alter table public.activity_logs enable row level security;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete set null,
  actor_id uuid references public.profiles(id),
  action text not null,
  resource text,
  ip_address text,
  user_agent text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_audit_workspace on public.audit_logs(workspace_id);
alter table public.audit_logs enable row level security;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text not null default 'free',
  status text default 'active',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.subscriptions enable row level security;

create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  feature text not null,
  quantity numeric(14,4) not null default 0,
  recorded_at timestamptz default now()
);
create index if not exists idx_usage_workspace on public.usage_records(workspace_id);
alter table public.usage_records enable row level security;

create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  stripe_invoice_id text,
  number text,
  amount_due numeric(12,2),
  currency text default 'USD',
  status text,
  invoice_pdf text,
  issued_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists idx_invoices_workspace on public.billing_invoices(workspace_id);
alter table public.billing_invoices enable row level security;

-- Integrations is a global catalog: read-only for any authenticated user
alter table public.integrations enable row level security;
drop policy if exists "integrations catalog read" on public.integrations;
create policy "integrations catalog read"
  on public.integrations for select using (auth.role() = 'authenticated');

-- Workspace-scoped policies
do $$
declare t text;
begin
  foreach t in array array[
    'campaigns','inbox_threads','inbox_messages',
    'automation_rules','automation_logs',
    'integration_connections','ai_provider_settings','ai_requests',
    'activity_logs','audit_logs',
    'subscriptions','usage_records','billing_invoices'
  ]
  loop
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);

    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;
