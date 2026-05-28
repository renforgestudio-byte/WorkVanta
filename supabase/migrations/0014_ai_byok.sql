-- WorkVanta V8 — AI BYOK (Bring-Your-Own-Key) + usage limits + billing
-- System tables: ai_provider_catalog, ai_model_catalog.
-- Per-workspace: workspace_ai_provider_settings (encrypted key column),
-- ai_usage_limits, ai_usage_events, ai_billing_events,
-- ai_feature_model_settings, ai_provider_connection_tests.

-- 1. ai_provider_catalog (system, no workspace_id) -----------------------
create table if not exists public.ai_provider_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category text not null default 'llm'
    check (category in ('llm','image','voice','embedding','vision','multimodal')),
  supports_byok boolean not null default true,
  requires_endpoint boolean not null default false,
  default_endpoint text,
  oauth_supported boolean not null default false,
  is_platform_default boolean not null default false,
  status text not null default 'active'
    check (status in ('active','disabled','beta')),
  sort_order integer not null default 0,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists ai_provider_catalog_updated on public.ai_provider_catalog;
create trigger ai_provider_catalog_updated before update on public.ai_provider_catalog
  for each row execute function public.set_updated_at();

alter table public.ai_provider_catalog enable row level security;

drop policy if exists "ai_provider_catalog read all" on public.ai_provider_catalog;
create policy "ai_provider_catalog read all"
  on public.ai_provider_catalog for select using (true);

drop policy if exists "ai_provider_catalog super admin write" on public.ai_provider_catalog;
create policy "ai_provider_catalog super admin write"
  on public.ai_provider_catalog for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 2. ai_model_catalog (system) -------------------------------------------
create table if not exists public.ai_model_catalog (
  id uuid primary key default gen_random_uuid(),
  provider_slug text not null references public.ai_provider_catalog(slug) on delete cascade,
  slug text not null,
  name text not null,
  display_name text,
  context_window integer,
  max_output_tokens integer,
  input_price_per_1m_cents integer,
  output_price_per_1m_cents integer,
  supports_vision boolean not null default false,
  supports_tools boolean not null default false,
  supports_streaming boolean not null default true,
  modality text not null default 'text'
    check (modality in ('text','image','voice','embedding','multimodal')),
  is_default boolean not null default false,
  status text not null default 'active'
    check (status in ('active','deprecated','beta','disabled')),
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_slug, slug)
);

drop trigger if exists ai_model_catalog_updated on public.ai_model_catalog;
create trigger ai_model_catalog_updated before update on public.ai_model_catalog
  for each row execute function public.set_updated_at();

create index if not exists idx_ai_model_catalog_provider
  on public.ai_model_catalog(provider_slug, status);

alter table public.ai_model_catalog enable row level security;

drop policy if exists "ai_model_catalog read all" on public.ai_model_catalog;
create policy "ai_model_catalog read all"
  on public.ai_model_catalog for select using (true);

drop policy if exists "ai_model_catalog super admin write" on public.ai_model_catalog;
create policy "ai_model_catalog super admin write"
  on public.ai_model_catalog for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. workspace_ai_provider_settings --------------------------------------
-- api_key_encrypted: opaque ciphertext produced by app-layer encryption
-- (AES-GCM with WORKSPACE_AI_KEY_ENC from env). DB never sees plaintext.
create table if not exists public.workspace_ai_provider_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider_slug text not null references public.ai_provider_catalog(slug),
  display_name text,
  api_key_encrypted text,
  api_key_last4 text,
  endpoint_url text,
  default_model_slug text,
  enabled boolean not null default true,
  is_default boolean not null default false,
  status text not null default 'needs_setup'
    check (status in (
      'not_configured','needs_setup','testing','connected',
      'error','disabled','rate_limited','expired','not_allowed_by_plan'
    )),
  last_error text,
  last_tested_at timestamptz,
  last_used_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider_slug)
);

drop trigger if exists workspace_ai_provider_settings_updated on public.workspace_ai_provider_settings;
create trigger workspace_ai_provider_settings_updated before update on public.workspace_ai_provider_settings
  for each row execute function public.set_updated_at();

create index if not exists idx_workspace_ai_provider_settings_workspace
  on public.workspace_ai_provider_settings(workspace_id);
create index if not exists idx_workspace_ai_provider_settings_default
  on public.workspace_ai_provider_settings(workspace_id, is_default)
  where is_default = true;

alter table public.workspace_ai_provider_settings enable row level security;

-- READ: admins/managers/owners only (not regular members; keys are sensitive)
drop policy if exists "workspace_ai_settings read admins" on public.workspace_ai_provider_settings;
create policy "workspace_ai_settings read admins"
  on public.workspace_ai_provider_settings for select
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin','manager']
  ));

-- WRITE: only owners and admins (managers excluded to prevent key leakage)
drop policy if exists "workspace_ai_settings write owners admins" on public.workspace_ai_provider_settings;
create policy "workspace_ai_settings write owners admins"
  on public.workspace_ai_provider_settings for all
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ))
  with check (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

drop policy if exists "workspace_ai_settings super admin read" on public.workspace_ai_provider_settings;
create policy "workspace_ai_settings super admin read"
  on public.workspace_ai_provider_settings for select
  using (public.is_super_admin());

-- 4. ai_provider_connection_tests (audit trail of test pings) -----------
create table if not exists public.ai_provider_connection_tests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider_settings_id uuid not null references public.workspace_ai_provider_settings(id) on delete cascade,
  tested_by uuid references public.profiles(id),
  result text not null
    check (result in ('success','failure')),
  status_code integer,
  error_message text,
  latency_ms integer,
  model_slug text,
  tested_at timestamptz not null default now()
);

create index if not exists idx_ai_provider_tests_workspace
  on public.ai_provider_connection_tests(workspace_id, tested_at desc);

alter table public.ai_provider_connection_tests enable row level security;

drop policy if exists "ai_provider_tests read admins" on public.ai_provider_connection_tests;
create policy "ai_provider_tests read admins"
  on public.ai_provider_connection_tests for select
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin','manager']
  ));

drop policy if exists "ai_provider_tests insert admins" on public.ai_provider_connection_tests;
create policy "ai_provider_tests insert admins"
  on public.ai_provider_connection_tests for insert
  with check (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

-- 5. ai_usage_limits (per workspace, per provider category) -------------
create table if not exists public.ai_usage_limits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  scope text not null default 'workspace'
    check (scope in ('workspace','provider','feature','addon')),
  provider_slug text,
  feature_key text,
  ai_addon_slug text,
  monthly_action_limit integer,
  monthly_token_limit bigint,
  monthly_cost_cap_cents integer,
  alert_threshold_pct integer not null default 80
    check (alert_threshold_pct between 0 and 100),
  hard_block_on_limit boolean not null default true,
  current_period_start timestamptz not null default date_trunc('month', now()),
  current_period_end timestamptz not null default (date_trunc('month', now()) + interval '1 month'),
  current_actions integer not null default 0,
  current_tokens bigint not null default 0,
  current_cost_cents integer not null default 0,
  last_reset_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One limit row per (workspace, scope, optional discriminator). Postgres
-- treats NULLs as distinct in unique constraints, so we use coalesce()
-- inside a unique INDEX (legal) rather than a UNIQUE constraint (illegal).
create unique index if not exists uniq_ai_usage_limits_scope
  on public.ai_usage_limits (
    workspace_id, scope,
    coalesce(provider_slug, ''),
    coalesce(feature_key, ''),
    coalesce(ai_addon_slug, '')
  );

drop trigger if exists ai_usage_limits_updated on public.ai_usage_limits;
create trigger ai_usage_limits_updated before update on public.ai_usage_limits
  for each row execute function public.set_updated_at();

create index if not exists idx_ai_usage_limits_workspace
  on public.ai_usage_limits(workspace_id, scope);

alter table public.ai_usage_limits enable row level security;

drop policy if exists "ai_usage_limits read members" on public.ai_usage_limits;
create policy "ai_usage_limits read members"
  on public.ai_usage_limits for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "ai_usage_limits write admins" on public.ai_usage_limits;
create policy "ai_usage_limits write admins"
  on public.ai_usage_limits for all
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ))
  with check (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

-- 6. ai_usage_events (every AI call) -------------------------------------
create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references public.profiles(id),
  provider_slug text not null,
  model_slug text,
  feature_key text not null,
  request_kind text,
  input_tokens integer,
  output_tokens integer,
  total_tokens integer,
  estimated_cost_cents integer,
  request_ms integer,
  succeeded boolean not null default true,
  error_code text,
  error_message text,
  related_entity_type text,
  related_entity_id uuid,
  is_byok boolean not null default false,
  is_billable boolean not null default false,
  request_metadata_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_events_workspace_time
  on public.ai_usage_events(workspace_id, created_at desc);
create index if not exists idx_ai_usage_events_feature
  on public.ai_usage_events(workspace_id, feature_key, created_at desc);
create index if not exists idx_ai_usage_events_user
  on public.ai_usage_events(user_id, created_at desc);
-- Index on date_trunc('month', timestamptz) is not allowed because the
-- two-argument form is STABLE (depends on session timezone). Monthly
-- aggregations work fine via the workspace_time index above with a date
-- filter; if it ever becomes a hotspot, add the 3-arg form on PG 16+:
--   date_trunc('month', created_at, 'UTC')

alter table public.ai_usage_events enable row level security;

drop policy if exists "ai_usage_events read members" on public.ai_usage_events;
create policy "ai_usage_events read members"
  on public.ai_usage_events for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "ai_usage_events insert system" on public.ai_usage_events;
create policy "ai_usage_events insert system"
  on public.ai_usage_events for insert
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "ai_usage_events super admin all" on public.ai_usage_events;
create policy "ai_usage_events super admin all"
  on public.ai_usage_events for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 7. ai_billing_events (billable add-on usage rolled up to Stripe) ------
create table if not exists public.ai_billing_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  ai_addon_slug text not null,
  usage_event_id uuid references public.ai_usage_events(id) on delete set null,
  amount_cents integer not null,
  quantity integer not null default 1,
  stripe_invoice_item_id text,
  stripe_usage_record_id text,
  billing_period_start timestamptz not null,
  billing_period_end timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending','reported','invoiced','failed','void')),
  reported_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists ai_billing_events_updated on public.ai_billing_events;
create trigger ai_billing_events_updated before update on public.ai_billing_events
  for each row execute function public.set_updated_at();

create index if not exists idx_ai_billing_events_workspace
  on public.ai_billing_events(workspace_id, status, created_at desc);
create index if not exists idx_ai_billing_events_period
  on public.ai_billing_events(workspace_id, billing_period_start, billing_period_end);

alter table public.ai_billing_events enable row level security;

drop policy if exists "ai_billing_events read owners admins" on public.ai_billing_events;
create policy "ai_billing_events read owners admins"
  on public.ai_billing_events for select
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

drop policy if exists "ai_billing_events super admin all" on public.ai_billing_events;
create policy "ai_billing_events super admin all"
  on public.ai_billing_events for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8. ai_feature_model_settings (override which model runs which feature) -
create table if not exists public.ai_feature_model_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  feature_key text not null,
  provider_slug text not null references public.ai_provider_catalog(slug),
  model_slug text not null,
  enabled boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, feature_key)
);

drop trigger if exists ai_feature_model_settings_updated on public.ai_feature_model_settings;
create trigger ai_feature_model_settings_updated before update on public.ai_feature_model_settings
  for each row execute function public.set_updated_at();

alter table public.ai_feature_model_settings enable row level security;

drop policy if exists "ai_feature_model_settings read members" on public.ai_feature_model_settings;
create policy "ai_feature_model_settings read members"
  on public.ai_feature_model_settings for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "ai_feature_model_settings write admins" on public.ai_feature_model_settings;
create policy "ai_feature_model_settings write admins"
  on public.ai_feature_model_settings for all
  using (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ))
  with check (public.has_workspace_role(
    workspace_id,
    array['owner','admin']
  ));

-- 9. Seed ai_provider_catalog (idempotent) -------------------------------
insert into public.ai_provider_catalog
  (slug, name, description, category, supports_byok, requires_endpoint,
   default_endpoint, oauth_supported, is_platform_default, status, sort_order)
values
  ('platform_default','WorkVanta Platform AI',
   'Default platform-hosted AI. Used when workspace has not configured BYOK.',
   'multimodal', false, false, null, false, true, 'active', 1),
  ('anthropic','Anthropic',
   'Claude models via the Anthropic API. Bring your own key.',
   'llm', true, false, 'https://api.anthropic.com', false, false, 'active', 2),
  ('openai','OpenAI',
   'GPT and DALL-E models via OpenAI. Bring your own key.',
   'multimodal', true, false, 'https://api.openai.com/v1', false, false, 'active', 3),
  ('google_gemini','Google Gemini',
   'Gemini models via Google AI Studio. Bring your own key.',
   'multimodal', true, false, 'https://generativelanguage.googleapis.com/v1', false, false, 'active', 4),
  ('openrouter','OpenRouter',
   'Multi-provider routing via OpenRouter. Bring your own key.',
   'llm', true, false, 'https://openrouter.ai/api/v1', false, false, 'active', 5),
  ('ollama_local','Ollama (local/self-hosted)',
   'Self-hosted Ollama endpoint. Specify endpoint URL; no API key required.',
   'llm', true, true, 'http://localhost:11434', false, false, 'active', 6),
  ('custom_openai_compatible','Custom (OpenAI-compatible)',
   'Any OpenAI-compatible endpoint. Specify endpoint URL and API key.',
   'llm', true, true, null, false, false, 'active', 7),
  ('elevenlabs','ElevenLabs',
   'Voice synthesis. Bring your own key. Sold via AI Voice add-on.',
   'voice', true, false, 'https://api.elevenlabs.io/v1', false, false, 'active', 8)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  supports_byok = excluded.supports_byok,
  requires_endpoint = excluded.requires_endpoint,
  default_endpoint = excluded.default_endpoint,
  is_platform_default = excluded.is_platform_default,
  sort_order = excluded.sort_order,
  status = excluded.status;

-- 10. Seed ai_model_catalog (idempotent) ---------------------------------
-- Prices are illustrative defaults; Super Admin can refresh from /admin/ai-providers.
insert into public.ai_model_catalog
  (provider_slug, slug, name, display_name, context_window, max_output_tokens,
   input_price_per_1m_cents, output_price_per_1m_cents,
   supports_vision, supports_tools, modality, is_default, status)
values
  -- Anthropic
  ('anthropic','claude-opus-4-7','Claude Opus 4.7','Opus 4.7 (most capable)',
   200000, 8192, 1500, 7500, true, true, 'text', true, 'active'),
  ('anthropic','claude-sonnet-4-6','Claude Sonnet 4.6','Sonnet 4.6 (balanced)',
   200000, 8192, 300, 1500, true, true, 'text', false, 'active'),
  ('anthropic','claude-haiku-4-5','Claude Haiku 4.5','Haiku 4.5 (fast)',
   200000, 8192, 80, 400, true, true, 'text', false, 'active'),
  -- OpenAI
  ('openai','gpt-4o','GPT-4o','GPT-4o (multimodal)',
   128000, 16384, 250, 1000, true, true, 'multimodal', true, 'active'),
  ('openai','gpt-4o-mini','GPT-4o mini','GPT-4o mini (fast)',
   128000, 16384, 15, 60, true, true, 'multimodal', false, 'active'),
  ('openai','dall-e-3','DALL-E 3','DALL-E 3 (image)',
   null, null, null, null, false, false, 'image', false, 'active'),
  -- Google
  ('google_gemini','gemini-1.5-pro','Gemini 1.5 Pro','Gemini 1.5 Pro',
   1000000, 8192, 350, 1050, true, true, 'multimodal', true, 'active'),
  ('google_gemini','gemini-1.5-flash','Gemini 1.5 Flash','Gemini 1.5 Flash',
   1000000, 8192, 35, 105, true, true, 'multimodal', false, 'active'),
  -- Platform default
  ('platform_default','platform_balanced','WorkVanta balanced','WorkVanta balanced',
   200000, 8192, null, null, true, true, 'text', true, 'active'),
  ('platform_default','platform_fast','WorkVanta fast','WorkVanta fast',
   200000, 8192, null, null, true, true, 'text', false, 'active')
on conflict (provider_slug, slug) do update set
  name = excluded.name,
  display_name = excluded.display_name,
  context_window = excluded.context_window,
  max_output_tokens = excluded.max_output_tokens,
  input_price_per_1m_cents = excluded.input_price_per_1m_cents,
  output_price_per_1m_cents = excluded.output_price_per_1m_cents,
  supports_vision = excluded.supports_vision,
  supports_tools = excluded.supports_tools,
  modality = excluded.modality,
  is_default = excluded.is_default,
  status = excluded.status;

-- 11. Late FK from message_ai_drafts → ai_usage_events (created in 0013,
-- target table created above in 0014). Idempotent.
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'message_ai_drafts_ai_usage_event_id_fkey'
  ) then
    alter table public.message_ai_drafts
      add constraint message_ai_drafts_ai_usage_event_id_fkey
      foreign key (ai_usage_event_id)
      references public.ai_usage_events(id)
      on delete set null;
  end if;
end $$;

-- 12. Helper: check + decrement AI usage limit in one round-trip --------
create or replace function public.consume_ai_usage(
  p_workspace_id uuid,
  p_provider_slug text,
  p_feature_key text,
  p_addon_slug text,
  p_actions integer default 1,
  p_tokens bigint default 0,
  p_cost_cents integer default 0
)
returns table(allowed boolean, limit_reached boolean, remaining_actions integer, scope text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit record;
begin
  -- Try the most specific limit first (addon > feature > provider > workspace).
  select * into v_limit from public.ai_usage_limits l
   where l.workspace_id = p_workspace_id
     and (
       (l.scope = 'addon'    and l.ai_addon_slug = p_addon_slug) or
       (l.scope = 'feature'  and l.feature_key   = p_feature_key) or
       (l.scope = 'provider' and l.provider_slug = p_provider_slug) or
       (l.scope = 'workspace')
     )
   order by case l.scope
     when 'addon'    then 1
     when 'feature'  then 2
     when 'provider' then 3
     when 'workspace' then 4
     else 5
   end
   limit 1;

  if not found then
    -- No limit configured: allowed by default (Enterprise/unconfigured workspaces).
    return query select true, false, null::integer, 'unlimited'::text;
    return;
  end if;

  -- Reset window if expired.
  if v_limit.current_period_end <= now() then
    update public.ai_usage_limits
       set current_period_start = date_trunc('month', now()),
           current_period_end   = date_trunc('month', now()) + interval '1 month',
           current_actions = 0,
           current_tokens = 0,
           current_cost_cents = 0,
           last_reset_at = now()
     where id = v_limit.id
     returning * into v_limit;
  end if;

  -- Check action limit.
  if v_limit.monthly_action_limit is not null
     and (v_limit.current_actions + p_actions) > v_limit.monthly_action_limit
     and v_limit.hard_block_on_limit then
    return query select false, true,
      greatest(v_limit.monthly_action_limit - v_limit.current_actions, 0),
      v_limit.scope;
    return;
  end if;

  -- Increment counters.
  update public.ai_usage_limits
     set current_actions = current_actions + p_actions,
         current_tokens = current_tokens + p_tokens,
         current_cost_cents = current_cost_cents + p_cost_cents
   where id = v_limit.id
   returning * into v_limit;

  return query select true, false,
    case when v_limit.monthly_action_limit is null
         then null::integer
         else v_limit.monthly_action_limit - v_limit.current_actions
    end,
    v_limit.scope;
end $$;
