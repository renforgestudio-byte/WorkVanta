-- WorkVanta V8 Phase 6 — Local Business / Customer Experience vertical.
-- bookings, reviews, customer_feedback, surveys, survey_responses, service_requests.

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  customer_contact_id uuid references public.contacts(id) on delete set null,
  customer_name text,
  customer_email text,
  customer_phone text,
  service_name text not null,
  status text not null default 'requested'
    check (status in ('requested','confirmed','completed','cancelled','no_show')),
  scheduled_at timestamptz not null,
  duration_minutes integer default 60,
  assigned_to uuid references public.profiles(id) on delete set null,
  price numeric(12,2),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source text not null default 'manual'
    check (source in ('manual','google','yelp','facebook','website','other')),
  reviewer_name text,
  rating integer not null default 5 check (rating between 1 and 5),
  body text,
  status text not null default 'published' check (status in ('published','hidden','flagged')),
  responded boolean not null default false,
  response text,
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  feedback_type text not null default 'general'
    check (feedback_type in ('general','complaint','suggestion','compliment','nps')),
  score integer,
  message text,
  status text not null default 'new' check (status in ('new','reviewed','actioned','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.surveys (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','active','closed')),
  questions_json jsonb not null default '[]'::jsonb,
  response_count integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid not null references public.surveys(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  respondent_email text,
  answers_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  customer_contact_id uuid references public.contacts(id) on delete set null,
  title text not null,
  description text,
  channel text default 'web',
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open'
    check (status in ('open','in_progress','waiting','resolved','closed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array[
    'bookings','reviews','customer_feedback','surveys','survey_responses','service_requests'
  ]
  loop
    if t <> 'survey_responses' then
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
