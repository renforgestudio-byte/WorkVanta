-- WorkVanta — Phase 2 extras + CMS seed data
-- Adds: pricing_features (normalized feature catalog), platform_banners,
-- cms_pages.category (so /admin/legal can filter), and idempotent seeds for
-- pricing plans, AI add-ons, industry pages, FAQs, and feature flags.

-- 1. cms_pages.category --------------------------------------------------
alter table public.cms_pages
  add column if not exists category text not null default 'marketing';

create index if not exists idx_cms_pages_category on public.cms_pages(category);

-- 2. pricing_features (normalized catalog used for comparison tables) ----
create table if not exists public.pricing_features (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  description text,
  category text not null default 'general',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.pricing_features enable row level security;

drop policy if exists "pricing_features public read" on public.pricing_features;
create policy "pricing_features public read"
  on public.pricing_features for select using (true);

drop policy if exists "pricing_features super admin write" on public.pricing_features;
create policy "pricing_features super admin write"
  on public.pricing_features for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 3. platform_banners ----------------------------------------------------
create table if not exists public.platform_banners (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  link_url text,
  link_label text,
  severity text not null default 'info',
  audience text not null default 'all',
  status public.cms_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists platform_banners_updated on public.platform_banners;
create trigger platform_banners_updated before update on public.platform_banners
  for each row execute function public.set_updated_at();

alter table public.platform_banners enable row level security;

drop policy if exists "platform_banners public read active" on public.platform_banners;
create policy "platform_banners public read active"
  on public.platform_banners for select
  using (
    status = 'published'
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

drop policy if exists "platform_banners super admin all" on public.platform_banners;
create policy "platform_banners super admin all"
  on public.platform_banners for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 4. Seed pricing_features ----------------------------------------------
insert into public.pricing_features (key, label, category, sort_order) values
  ('workspaces',     'Workspaces',              'limits', 1),
  ('seats',          'Team seats',              'limits', 2),
  ('records',        'Total records',           'limits', 3),
  ('crm',            'CRM (leads/deals/contacts)', 'core', 10),
  ('tasks',          'Tasks & calendar',        'core', 11),
  ('docs',           'Documents & SOPs',        'core', 12),
  ('automations',    'Automations',             'ops', 20),
  ('approvals',      'Approvals & roles',       'ops', 21),
  ('integrations',   'Integrations',            'ops', 22),
  ('reports',        'Reports & analytics',     'ops', 23),
  ('audit_logs',     'Audit logs',              'security', 30),
  ('sso',            'SSO / SAML',              'security', 31),
  ('client_portal',  'Branded client portal',   'experience', 40),
  ('priority_support','Priority support',       'support', 50),
  ('sla',            'Uptime SLA',              'support', 51)
on conflict (key) do nothing;

-- 5. Seed pricing_plans (idempotent) ------------------------------------
-- Prices are stored in cents (integer). Annual price is per-month equivalent.
insert into public.pricing_plans
  (slug, name, tagline, monthly_price, annual_price, seat_limit,
   feature_limits_json, features_json, is_featured, is_enterprise, sort_order, status)
values
  ('starter', 'Starter',
   'For solo operators validating the workflow',
   0, 0, 1,
   '{"records": 250, "workspaces": 1, "integrations": 2}'::jsonb,
   '["crm","tasks","docs"]'::jsonb,
   false, false, 1, 'published'),
  ('professional', 'Professional',
   'For small teams and growing agencies',
   9900, 7900, 5,
   '{"records": 5000, "workspaces": 1, "integrations": 5}'::jsonb,
   '["crm","tasks","docs","automations","integrations","reports"]'::jsonb,
   true, false, 2, 'published'),
  ('business', 'Business',
   'For teams that need operations depth',
   24900, 19900, 20,
   '{"records": 25000, "workspaces": 3, "integrations": 10}'::jsonb,
   '["crm","tasks","docs","automations","approvals","integrations","reports","audit_logs","client_portal"]'::jsonb,
   false, false, 3, 'published'),
  ('scale', 'Scale',
   'For multi-location and high-volume operations',
   49900, 39900, 50,
   '{"records": 250000, "workspaces": 10, "integrations": 25}'::jsonb,
   '["crm","tasks","docs","automations","approvals","integrations","reports","audit_logs","client_portal","priority_support"]'::jsonb,
   false, false, 4, 'published'),
  ('enterprise', 'Enterprise',
   'Custom for healthcare, brokerages, franchises',
   null, null, null,
   '{"records": null, "workspaces": null, "integrations": null}'::jsonb,
   '["crm","tasks","docs","automations","approvals","integrations","reports","audit_logs","client_portal","priority_support","sso","sla"]'::jsonb,
   false, true, 5, 'published')
on conflict (slug) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  monthly_price = excluded.monthly_price,
  annual_price = excluded.annual_price,
  seat_limit = excluded.seat_limit,
  feature_limits_json = excluded.feature_limits_json,
  features_json = excluded.features_json,
  is_featured = excluded.is_featured,
  is_enterprise = excluded.is_enterprise,
  sort_order = excluded.sort_order;

-- 6. Seed ai_addons (idempotent) ----------------------------------------
insert into public.ai_addons
  (slug, name, description, price, billing_interval, included_credits,
   models_allowed, is_enterprise_only, sort_order, status)
values
  ('ai_assistant_basic', 'AI Assistant Basic',
   'Summaries, task suggestions, email drafts, SOP search',
   4900, 'monthly', 100000,
   '["claude-haiku","gpt-4o-mini"]'::jsonb, false, 1, 'published'),
  ('ai_automation_pro', 'AI Automation Pro',
   'Workflow generation, lead-response drafts, campaign briefs, content approvals',
   14900, 'monthly', 500000,
   '["claude-sonnet","gpt-4o"]'::jsonb, false, 2, 'published'),
  ('brand_creative_ai', 'Brand & Creative AI',
   'Brand intelligence, creative/poster generation, campaign templates',
   19900, 'monthly', 250000,
   '["claude-sonnet","gpt-4o","dall-e-3"]'::jsonb, false, 3, 'published'),
  ('ai_voice', 'AI Voice / Receptionist',
   'Call answering, routing, booking requests — requires provider setup',
   29900, 'monthly', 5000,
   '["elevenlabs","retell"]'::jsonb, false, 4, 'published'),
  ('healthcare_ai', 'Healthcare AI Pack',
   'Clinical summaries and patient workflows — strict HIPAA review gates',
   0, 'monthly', null,
   '["claude-sonnet-hipaa"]'::jsonb, true, 5, 'published')
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  billing_interval = excluded.billing_interval,
  included_credits = excluded.included_credits,
  models_allowed = excluded.models_allowed,
  is_enterprise_only = excluded.is_enterprise_only,
  sort_order = excluded.sort_order;

-- 7. Seed industry_solutions (idempotent) -------------------------------
insert into public.industry_solutions
  (industry_key, title, tagline, modules_json, benefits_json, compliance_notes, sort_order, status)
values
  ('real_estate', 'Real Estate Brokerages',
   'CRM, listings, transactions, and rent collection in one command center',
   '["crm","leads","pipeline","deals","properties","units","tenants","leases","showings","rent_collection","transactions","maintenance"]'::jsonb,
   '["Close more deals with a single source of truth","Automate rent collection and reminders","Track owner statements and disbursements","Compliance-friendly transaction audit trail"]'::jsonb,
   'Fair Housing, licensing, MLS-adjacent records, transaction audit trail',
   1, 'published'),
  ('contractor', 'Contractors & Field Service',
   'Estimates, work orders, scheduling, and safety in the field',
   '["projects","estimates","work_orders","scheduling","purchase_orders","safety","timesheets","clients"]'::jsonb,
   '["Win more jobs with branded estimates","Schedule crews and assets visually","Capture field photos and safety logs","Job costing and material/labor tracking"]'::jsonb,
   'OSHA, municipal codes, lien documentation, job costing',
   2, 'published'),
  ('local_business', 'Local Businesses',
   'Bookings, customers, loyalty, and reviews — built for service shops',
   '["bookings","customers","services","staff","messages","loyalty","campaigns","reviews","invoices"]'::jsonb,
   '["Fill your calendar with online bookings","Earn 5-star reviews automatically","Run loyalty programs without a separate tool","One-click POS invoices"]'::jsonb,
   'PCI-DSS, local labor rules, reputation guidelines',
   3, 'published'),
  ('healthcare', 'Clinics & Healthcare',
   'Patient management, encounters, care plans, and billing with audit trails',
   '["patients","appointments","providers","encounters","care_plans","lab_results","pharmacy","clinical_billing","clinical_messages"]'::jsonb,
   '["HIPAA-ready patterns out of the box","Audit every access to PHI","Secure messaging with patients","Workflow templates for common visits"]'::jsonb,
   'HIPAA/HITECH-ready patterns, BAA review required before production use',
   4, 'published'),
  ('home_care', 'Nurses & Home Care',
   'Caregiver scheduling, EVV, GPS visits, and family reporting',
   '["home_visits","care_plans","caregiver_scheduling","evv","gps_verification","visit_notes","family_reporting","billing"]'::jsonb,
   '["EVV-ready visit verification","GPS clock-in/out for caregivers","Family-friendly visit summaries","Medicaid audit readiness"]'::jsonb,
   'HIPAA, EVV, Medicaid audit readiness',
   5, 'published'),
  ('other', 'Other workplaces',
   'Generic modules for any service-based team',
   '["crm","tasks","docs","sops","automations","reports","billing"]'::jsonb,
   '["Adapt WorkVanta to your specific workflow","Enable just the modules you need","Bring your team into one system"]'::jsonb,
   null,
   6, 'published')
on conflict (industry_key) do update set
  title = excluded.title,
  tagline = excluded.tagline,
  modules_json = excluded.modules_json,
  benefits_json = excluded.benefits_json,
  compliance_notes = excluded.compliance_notes,
  sort_order = excluded.sort_order;

-- 8. Seed FAQs (idempotent) ---------------------------------------------
insert into public.faqs (category, question, answer, sort_order, status) values
  ('general',
   'How is WorkVanta different from generic CRMs?',
   'WorkVanta replaces fragmented tools (CRM + project management + SOPs + billing + brand) with one command center, with vertical templates for real estate, contractors, local business, healthcare, and home care.',
   1, 'published'),
  ('general',
   'Can I bring my own data?',
   'Yes. Every workspace ships with CSV importers for contacts, clients, properties, patients, tasks, and documents. We never insert demo data into your tenant.',
   2, 'published'),
  ('billing',
   'How does billing work?',
   'Plans are billed monthly or annually through Stripe. AI features are sold as separate add-ons billed per workspace. You only pay for what you enable.',
   1, 'published'),
  ('billing',
   'Do you offer a free plan?',
   'Yes — the Starter plan is free for one workspace with limited records. Upgrade at any time without losing data.',
   2, 'published'),
  ('security',
   'How is workspace data isolated?',
   'Every record is scoped by workspace_id and protected by Supabase Row Level Security. Cross-workspace reads are impossible at the database layer.',
   1, 'published'),
  ('security',
   'Is WorkVanta HIPAA-ready?',
   'The healthcare module follows HIPAA-ready patterns (audit logs, strict role controls, encrypted storage). A BAA with our infrastructure provider is required before storing PHI in production.',
   2, 'published'),
  ('integrations',
   'Which tools can I connect?',
   'Google Workspace, Microsoft 365, Slack, Stripe, QuickBooks, Salesforce, Canva, Figma, Meta/WhatsApp, and Zapier/Make-compatible webhooks. More on the roadmap.',
   1, 'published'),
  ('ai',
   'How does AI billing work?',
   'AI features are paid add-ons billed per workspace. Each add-on includes a monthly credit pool; overage is metered through Stripe. You can disable add-ons at any time.',
   1, 'published')
on conflict do nothing;

-- 9. Seed feature_flags (idempotent) ------------------------------------
insert into public.feature_flags (key, name, enabled_globally, rollout_percentage) values
  ('public_pricing',          'Show public pricing',                 true,  100),
  ('public_blog',              'Publish blog index',                  false, 0),
  ('public_updates',           'Publish updates index',               true,  100),
  ('ai_addons_visible',        'Show AI add-ons on pricing page',     true,  100),
  ('healthcare_module',        'Enable Clinic/Healthcare module',     true,  100),
  ('home_care_module',         'Enable Nurses/Home Care module',      true,  100),
  ('field_service_module',     'Enable Contractors/Field module',     true,  100),
  ('local_business_module',    'Enable Local Business module',        true,  100),
  ('platform_banner_enabled',  'Show platform banner site-wide',      false, 0)
on conflict (key) do nothing;

-- 9b. Super-admin read access to tenant tables (additive, not replacing
-- existing workspace-member policies). Postgres ORs multiple policies on the
-- same operation, so members keep their workspace-scoped access AND the
-- super admin gains a global read.
do $$
declare t text;
begin
  for t in select unnest(array[
    'workspaces','workspace_members','profiles',
    'subscriptions','usage_records','billing_invoices',
    'audit_logs','activity_logs',
    'integration_connections'
  ])
  loop
    execute format(
      'drop policy if exists "%1$s super admin read" on public.%1$s',
      t
    );
    execute format(
      'create policy "%1$s super admin read" on public.%1$s for select using (public.is_super_admin())',
      t
    );
  end loop;
end $$;

-- 10. Seed default cms_pages so the public site renders before the admin
-- has filled them in. Each row is in 'draft' status by default; the admin
-- publishes from /admin/cms/pages.
insert into public.cms_pages (slug, title, seo_title, seo_description, category, status, sections_json) values
  ('home', 'WorkVanta — Business Command Center',
   'WorkVanta — Multi-tenant SaaS command center for service businesses',
   'Replace CRM, project management, SOPs, billing, and brand tools with one premium platform built for real estate, contractors, healthcare, home care, and local business.',
   'marketing', 'draft',
   '[{"type":"hero","content":{"eyebrow":"For service businesses","title":"Run every part of your business in one command center","body":"WorkVanta unifies CRM, operations, SOPs, brand, and billing for real estate, contractors, healthcare, home care, and local business.","cta":{"label":"Start free","href":"/signup"}}}]'::jsonb),
  ('features', 'Features', 'WorkVanta — Features', 'Every module you need: CRM, tasks, SOPs, brand, automations, AI, billing.', 'marketing', 'draft', '[]'::jsonb),
  ('about', 'About', 'WorkVanta — About', 'How WorkVanta replaces fragmented tools with one premium command center.', 'marketing', 'draft', '[]'::jsonb),
  ('contact', 'Contact', 'WorkVanta — Contact us', 'Talk to the team about your workspace setup.', 'marketing', 'draft', '[]'::jsonb),
  ('security', 'Security', 'WorkVanta — Security', 'How WorkVanta protects your data: RLS, audit logs, role-based access.', 'legal', 'draft', '[]'::jsonb),
  ('privacy', 'Privacy Policy', 'WorkVanta — Privacy Policy', 'How we collect, use, and protect personal information.', 'legal', 'draft', '[]'::jsonb),
  ('terms', 'Terms of Service', 'WorkVanta — Terms of Service', 'The terms that govern use of WorkVanta.', 'legal', 'draft', '[]'::jsonb)
on conflict (slug) do nothing;
