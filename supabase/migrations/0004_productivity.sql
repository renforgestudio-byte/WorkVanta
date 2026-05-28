-- Tasks, Calendar, Meetings, Timesheets

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  project text,
  assignee_id uuid references public.profiles(id),
  related_contact_id uuid references public.contacts(id) on delete set null,
  related_deal_id uuid references public.deals(id) on delete set null,
  related_client_id uuid references public.clients(id) on delete set null,
  due_date timestamptz,
  completed_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_tasks_workspace on public.tasks(workspace_id);
create index if not exists idx_tasks_assignee on public.tasks(assignee_id);
create index if not exists idx_tasks_due on public.tasks(due_date);
drop trigger if exists tasks_updated on public.tasks;
create trigger tasks_updated before update on public.tasks for each row execute function public.set_updated_at();
alter table public.tasks enable row level security;

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  event_type text not null default 'event',
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean default false,
  location text,
  meeting_url text,
  organizer_id uuid references public.profiles(id),
  attendees jsonb default '[]'::jsonb,
  related_contact_id uuid references public.contacts(id) on delete set null,
  related_deal_id uuid references public.deals(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_events_workspace on public.calendar_events(workspace_id);
create index if not exists idx_events_start on public.calendar_events(start_at);
drop trigger if exists events_updated on public.calendar_events;
create trigger events_updated before update on public.calendar_events for each row execute function public.set_updated_at();
alter table public.calendar_events enable row level security;

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  event_id uuid references public.calendar_events(id) on delete cascade,
  title text not null,
  scheduled_at timestamptz not null,
  duration_minutes integer default 30,
  meeting_url text,
  notes text,
  agenda text,
  recording_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_meetings_workspace on public.meetings(workspace_id);
drop trigger if exists meetings_updated on public.meetings;
create trigger meetings_updated before update on public.meetings for each row execute function public.set_updated_at();
alter table public.meetings enable row level security;

create table if not exists public.timesheets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  task_id uuid references public.tasks(id) on delete set null,
  project text,
  client_id uuid references public.clients(id) on delete set null,
  description text,
  date date not null,
  hours numeric(5,2) not null check (hours >= 0 and hours <= 24),
  billable boolean default true,
  rate_per_hour numeric(10,2),
  approved boolean default false,
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_ts_workspace on public.timesheets(workspace_id);
create index if not exists idx_ts_user_date on public.timesheets(user_id, date);
drop trigger if exists ts_updated on public.timesheets;
create trigger ts_updated before update on public.timesheets for each row execute function public.set_updated_at();
alter table public.timesheets enable row level security;

-- RLS uniform pattern
do $$
declare t text;
begin
  foreach t in array array[
    'tasks','calendar_events','meetings','timesheets'
  ]
  loop
    execute format('drop policy if exists "%1$s read" on public.%1$s', t);
    execute format('create policy "%1$s read" on public.%1$s for select using (public.is_workspace_member(workspace_id))', t);

    execute format('drop policy if exists "%1$s write" on public.%1$s', t);
    execute format('create policy "%1$s write" on public.%1$s for all using (public.can_write_workspace(workspace_id)) with check (public.can_write_workspace(workspace_id))', t);
  end loop;
end $$;
