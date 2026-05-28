-- WorkVanta — CMS core
-- Platform-scoped (no workspace_id). Public users read where status = 'published';
-- super admin reads/writes everything via `public.is_super_admin()`.

do $$ begin
  create type public.cms_status as enum ('draft','published','archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.update_severity as enum ('info','warning','critical');
exception when duplicate_object then null; end $$;

-- 1. cms_pages -----------------------------------------------------------
create table if not exists public.cms_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  seo_title text,
  seo_description text,
  og_image_url text,
  sections_json jsonb not null default '[]'::jsonb,
  status public.cms_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists cms_pages_updated on public.cms_pages;
create trigger cms_pages_updated before update on public.cms_pages
  for each row execute function public.set_updated_at();

alter table public.cms_pages enable row level security;

drop policy if exists "cms_pages public read published" on public.cms_pages;
create policy "cms_pages public read published"
  on public.cms_pages for select using (status = 'published');

drop policy if exists "cms_pages super admin all" on public.cms_pages;
create policy "cms_pages super admin all"
  on public.cms_pages for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 2. cms_sections (reusable named blocks, e.g. global footer, top banner) -
create table if not exists public.cms_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  type text not null,
  content_json jsonb not null default '{}'::jsonb,
  visibility_rules jsonb not null default '{}'::jsonb,
  status public.cms_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists cms_sections_updated on public.cms_sections;
create trigger cms_sections_updated before update on public.cms_sections
  for each row execute function public.set_updated_at();

alter table public.cms_sections enable row level security;

drop policy if exists "cms_sections public read published" on public.cms_sections;
create policy "cms_sections public read published"
  on public.cms_sections for select using (status = 'published');

drop policy if exists "cms_sections super admin all" on public.cms_sections;
create policy "cms_sections super admin all"
  on public.cms_sections for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. cms_assets (uploaded media: logos, hero images, screenshots) ---------
create table if not exists public.cms_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  file_path text not null,
  alt_text text,
  asset_type text,
  usage_context text,
  source text,
  attribution_notes text,
  approved_for_use boolean not null default false,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.cms_assets enable row level security;

drop policy if exists "cms_assets public read approved" on public.cms_assets;
create policy "cms_assets public read approved"
  on public.cms_assets for select using (approved_for_use = true);

drop policy if exists "cms_assets super admin all" on public.cms_assets;
create policy "cms_assets super admin all"
  on public.cms_assets for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 4. testimonials ---------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  company text,
  quote text not null,
  avatar_url text,
  logo_url text,
  industry text,
  sort_order integer not null default 0,
  status public.cms_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists testimonials_updated on public.testimonials;
create trigger testimonials_updated before update on public.testimonials
  for each row execute function public.set_updated_at();

alter table public.testimonials enable row level security;

drop policy if exists "testimonials public read published" on public.testimonials;
create policy "testimonials public read published"
  on public.testimonials for select using (status = 'published');

drop policy if exists "testimonials super admin all" on public.testimonials;
create policy "testimonials super admin all"
  on public.testimonials for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 5. faqs -----------------------------------------------------------------
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'general',
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  status public.cms_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists faqs_updated on public.faqs;
create trigger faqs_updated before update on public.faqs
  for each row execute function public.set_updated_at();

alter table public.faqs enable row level security;

drop policy if exists "faqs public read published" on public.faqs;
create policy "faqs public read published"
  on public.faqs for select using (status = 'published');

drop policy if exists "faqs super admin all" on public.faqs;
create policy "faqs super admin all"
  on public.faqs for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 6. platform_updates (news + changelog) ----------------------------------
create table if not exists public.platform_updates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text not null,
  category text not null default 'release',
  severity public.update_severity not null default 'info',
  audience text not null default 'all',
  publish_date timestamptz,
  pinned boolean not null default false,
  status public.cms_status not null default 'draft',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists platform_updates_updated on public.platform_updates;
create trigger platform_updates_updated before update on public.platform_updates
  for each row execute function public.set_updated_at();

alter table public.platform_updates enable row level security;

drop policy if exists "platform_updates public read published" on public.platform_updates;
create policy "platform_updates public read published"
  on public.platform_updates for select using (status = 'published');

drop policy if exists "platform_updates super admin all" on public.platform_updates;
create policy "platform_updates super admin all"
  on public.platform_updates for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 7. industry_solutions ---------------------------------------------------
create table if not exists public.industry_solutions (
  id uuid primary key default gen_random_uuid(),
  industry_key text not null unique,
  title text not null,
  tagline text,
  hero_image_url text,
  modules_json jsonb not null default '[]'::jsonb,
  benefits_json jsonb not null default '[]'::jsonb,
  compliance_notes text,
  status public.cms_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists industry_solutions_updated on public.industry_solutions;
create trigger industry_solutions_updated before update on public.industry_solutions
  for each row execute function public.set_updated_at();

alter table public.industry_solutions enable row level security;

drop policy if exists "industry_solutions public read published" on public.industry_solutions;
create policy "industry_solutions public read published"
  on public.industry_solutions for select using (status = 'published');

drop policy if exists "industry_solutions super admin all" on public.industry_solutions;
create policy "industry_solutions super admin all"
  on public.industry_solutions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8. pricing_plans (synced with Stripe) -----------------------------------
create table if not exists public.pricing_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text,
  monthly_price integer,
  annual_price integer,
  currency text not null default 'USD',
  seat_limit integer,
  feature_limits_json jsonb not null default '{}'::jsonb,
  features_json jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_enterprise boolean not null default false,
  sort_order integer not null default 0,
  status public.cms_status not null default 'draft',
  stripe_product_id text,
  stripe_monthly_price_id text,
  stripe_annual_price_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists pricing_plans_updated on public.pricing_plans;
create trigger pricing_plans_updated before update on public.pricing_plans
  for each row execute function public.set_updated_at();

alter table public.pricing_plans enable row level security;

drop policy if exists "pricing_plans public read published" on public.pricing_plans;
create policy "pricing_plans public read published"
  on public.pricing_plans for select using (status = 'published');

drop policy if exists "pricing_plans super admin all" on public.pricing_plans;
create policy "pricing_plans super admin all"
  on public.pricing_plans for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 9. ai_addons (paid AI modules, billed per workspace) --------------------
create table if not exists public.ai_addons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  price integer not null,
  billing_interval text not null default 'monthly',
  included_credits integer,
  overage_rate numeric(10,4),
  models_allowed jsonb not null default '[]'::jsonb,
  is_enterprise_only boolean not null default false,
  sort_order integer not null default 0,
  status public.cms_status not null default 'draft',
  stripe_product_id text,
  stripe_price_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists ai_addons_updated on public.ai_addons;
create trigger ai_addons_updated before update on public.ai_addons
  for each row execute function public.set_updated_at();

alter table public.ai_addons enable row level security;

drop policy if exists "ai_addons public read published" on public.ai_addons;
create policy "ai_addons public read published"
  on public.ai_addons for select using (status = 'published');

drop policy if exists "ai_addons super admin all" on public.ai_addons;
create policy "ai_addons super admin all"
  on public.ai_addons for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 10. feature_flags (global + per-workspace overrides) --------------------
create table if not exists public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  enabled_globally boolean not null default false,
  workspace_overrides jsonb not null default '{}'::jsonb,
  rollout_percentage integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists feature_flags_updated on public.feature_flags;
create trigger feature_flags_updated before update on public.feature_flags
  for each row execute function public.set_updated_at();

alter table public.feature_flags enable row level security;

drop policy if exists "feature_flags read all" on public.feature_flags;
create policy "feature_flags read all"
  on public.feature_flags for select using (true);

drop policy if exists "feature_flags super admin write" on public.feature_flags;
create policy "feature_flags super admin write"
  on public.feature_flags for all
  using (public.is_super_admin())
  with check (public.is_super_admin());
