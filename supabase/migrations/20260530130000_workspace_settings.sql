-- Workspace-level general settings backing Settings → General:
-- description, business hours, regional formatting, and system preference
-- toggles. One row per workspace. Members can read; admins/owners can write.

create table if not exists public.workspace_settings (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,

  description text,

  -- Business hours
  work_week text not null default 'mon_fri',     -- mon_fri | mon_sat | all | custom
  workday_start text not null default '09:00',
  workday_end text not null default '17:00',
  time_format text not null default '12h',        -- 12h | 24h
  week_starts_on text not null default 'sunday',  -- sunday | monday

  -- Regional
  timezone text not null default 'UTC',
  currency text not null default 'USD',
  locale text not null default 'en-US',
  date_format text not null default 'MM/DD/YYYY',

  -- System preferences
  allow_task_assignments boolean not null default true,
  require_task_due_dates boolean not null default false,
  enable_time_tracking boolean not null default true,
  enable_email_notifications boolean not null default true,
  enable_timesheets boolean not null default true,
  allow_project_templates boolean not null default true,
  auto_archive_completed boolean not null default false,
  restrict_client_visibility boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspace_settings enable row level security;

drop policy if exists "workspace_settings read members" on public.workspace_settings;
create policy "workspace_settings read members"
  on public.workspace_settings for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "workspace_settings insert admins" on public.workspace_settings;
create policy "workspace_settings insert admins"
  on public.workspace_settings for insert
  with check (public.can_manage_workspace(workspace_id));

drop policy if exists "workspace_settings update admins" on public.workspace_settings;
create policy "workspace_settings update admins"
  on public.workspace_settings for update
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));

drop trigger if exists workspace_settings_updated on public.workspace_settings;
create trigger workspace_settings_updated before update on public.workspace_settings
  for each row execute function public.set_updated_at();
