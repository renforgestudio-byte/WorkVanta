-- Per-user preferences backing the Settings → Preferences and
-- Notification Preferences pages. Personal (one row per user), not
-- workspace-scoped, so theme/language/notification choices follow the user.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,

  -- Appearance
  theme text not null default 'system',          -- light | dark | system

  -- Notification channels (global master switches)
  email_notifications boolean not null default true,
  inapp_notifications boolean not null default true,
  sms_notifications boolean not null default false,

  -- Per-category channel matrix, e.g.
  -- { "mentions": {"email": true, "inapp": true, "sms": false}, ... }
  notification_channels jsonb not null default '{}'::jsonb,

  -- Quiet hours
  quiet_hours_enabled boolean not null default false,
  quiet_hours_start text,                         -- "22:00"
  quiet_hours_end text,                           -- "07:00"

  -- Digest cadence
  notification_digest text not null default 'instant', -- instant | daily | weekly

  -- Workspace / productivity defaults
  default_view text not null default 'list',      -- list | board
  default_dashboard text not null default 'dashboard',
  items_per_page integer not null default 25,
  date_format text not null default 'MM/DD/YYYY',

  -- Accessibility
  reduced_motion boolean not null default false,
  high_contrast boolean not null default false,
  keyboard_shortcuts boolean not null default true,

  -- Privacy
  show_online_status boolean not null default true,
  activity_visibility boolean not null default true,
  marketing_emails boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "user_preferences read self" on public.user_preferences;
create policy "user_preferences read self"
  on public.user_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "user_preferences insert self" on public.user_preferences;
create policy "user_preferences insert self"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences update self" on public.user_preferences;
create policy "user_preferences update self"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists user_preferences_updated on public.user_preferences;
create trigger user_preferences_updated before update on public.user_preferences
  for each row execute function public.set_updated_at();
