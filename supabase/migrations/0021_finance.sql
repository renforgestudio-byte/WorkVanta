-- WorkVanta V8 Phase 6 — Finance vertical.
-- Business finance (invoices a workspace sends to ITS clients, expenses,
-- payments, payroll, claims, owner statements). Distinct from billing_invoices
-- (0006), which are Stripe platform subscription invoices for WorkVanta itself.

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  number text not null,
  client_id uuid references public.clients(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft','sent','viewed','partial','paid','overdue','void')),
  currency text not null default 'USD',
  subtotal numeric(14,2) not null default 0,
  tax numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  amount_paid numeric(14,2) not null default 0,
  issue_date date not null default current_date,
  due_date date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, number)
);

create table if not exists public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(14,2) not null default 0,
  amount numeric(14,2) not null default 0,
  position integer not null default 0
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category text not null default 'general',
  vendor text,
  description text,
  amount numeric(14,2) not null default 0,
  currency text not null default 'USD',
  status text not null default 'pending'
    check (status in ('pending','approved','reimbursed','rejected')),
  expense_date date not null default current_date,
  receipt_file_id uuid references public.files(id) on delete set null,
  submitted_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  amount numeric(14,2) not null default 0,
  currency text not null default 'USD',
  method text not null default 'manual'
    check (method in ('manual','card','ach','cash','check','stripe','other')),
  status text not null default 'recorded'
    check (status in ('recorded','pending','succeeded','failed','refunded')),
  reference text,
  stripe_payment_intent_id text,
  received_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft'
    check (status in ('draft','approved','paid','cancelled')),
  total_gross numeric(14,2) not null default 0,
  total_net numeric(14,2) not null default 0,
  headcount integer not null default 0,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  claim_number text,
  claim_type text not null default 'general',
  status text not null default 'submitted'
    check (status in ('draft','submitted','in_review','approved','denied','paid','appealed')),
  amount numeric(14,2),
  payer text,
  subject_entity_type text,
  subject_entity_id uuid,
  submitted_date date,
  resolved_date date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.owner_statements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_contact_id uuid references public.contacts(id) on delete set null,
  property_id uuid references public.properties(id) on delete set null,
  period_start date not null,
  period_end date not null,
  gross_income numeric(14,2) not null default 0,
  expenses numeric(14,2) not null default 0,
  management_fee numeric(14,2) not null default 0,
  net_disbursement numeric(14,2) not null default 0,
  status text not null default 'draft'
    check (status in ('draft','finalized','sent','paid')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Triggers + indexes + RLS.
do $$
declare t text;
begin
  foreach t in array array[
    'invoices','invoice_lines','expenses','payments',
    'payroll_runs','claims','owner_statements'
  ]
  loop
    if t <> 'invoice_lines' and t <> 'payments' then
      execute format('drop trigger if exists %1$s_updated on public.%1$s', t);
      execute format('create trigger %1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
    end if;
    execute format('create index if not exists idx_%1$s_workspace on public.%1$s(workspace_id)', t);
    execute format('alter table public.%1$s enable row level security', t);
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);
    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;

create index if not exists idx_invoice_lines_invoice on public.invoice_lines(invoice_id);
create index if not exists idx_invoices_status on public.invoices(workspace_id, status);
create index if not exists idx_payments_invoice on public.payments(invoice_id);
