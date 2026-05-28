-- WorkVanta V8 Phase 1 — Generic forms, template library, multi-step
-- approval workflow. Used cross-module: contact forms on the public site,
-- intake forms in onboarding, request-approval flows in tasks/finance/
-- healthcare, content templates in CRM/messaging/SOPs/legal.

-- 1. template_categories ---------------------------------------------------
create table if not exists public.template_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (workspace_id, slug)
);

alter table public.template_categories enable row level security;

drop policy if exists "tpl_cat read members" on public.template_categories;
create policy "tpl_cat read members"
  on public.template_categories for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "tpl_cat write admins" on public.template_categories;
create policy "tpl_cat write admins"
  on public.template_categories for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 2. templates -------------------------------------------------------------
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category_id uuid references public.template_categories(id) on delete set null,
  kind text not null
    check (kind in ('email','sms','message','sop','document','proposal','contract','invoice','generic')),
  name text not null,
  description text,
  subject text,
  body text,
  body_html text,
  preview_text text,
  language text not null default 'en',
  is_shared boolean not null default true,
  status text not null default 'draft'
    check (status in ('draft','published','archived')),
  usage_count integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

drop trigger if exists templates_updated on public.templates;
create trigger templates_updated before update on public.templates
  for each row execute function public.set_updated_at();

create index if not exists idx_templates_workspace_kind
  on public.templates(workspace_id, kind)
  where deleted_at is null;
create index if not exists idx_templates_status
  on public.templates(workspace_id, status)
  where deleted_at is null;

alter table public.templates enable row level security;

drop policy if exists "templates read members" on public.templates;
create policy "templates read members"
  on public.templates for select
  using (
    public.is_workspace_member(workspace_id)
    and (is_shared or created_by = auth.uid())
  );

drop policy if exists "templates write members" on public.templates;
create policy "templates write members"
  on public.templates for all
  using (
    public.is_workspace_member(workspace_id)
    and (
      created_by = auth.uid()
      or public.has_workspace_role(workspace_id, array['owner','admin','manager'])
    )
  )
  with check (
    public.is_workspace_member(workspace_id)
    and (
      created_by = auth.uid()
      or public.has_workspace_role(workspace_id, array['owner','admin','manager'])
    )
  );

-- 3. template_variables ----------------------------------------------------
create table if not exists public.template_variables (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  key text not null,
  label text,
  default_value text,
  required boolean not null default false,
  position integer not null default 0,
  unique (template_id, key)
);

create index if not exists idx_template_variables_template
  on public.template_variables(template_id);

alter table public.template_variables enable row level security;

drop policy if exists "template_vars read members" on public.template_variables;
create policy "template_vars read members"
  on public.template_variables for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "template_vars write admins" on public.template_variables;
create policy "template_vars write admins"
  on public.template_variables for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 4. forms (public + internal) --------------------------------------------
create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  status text not null default 'draft'
    check (status in ('draft','published','archived')),
  visibility text not null default 'internal'
    check (visibility in ('internal','public','password_protected')),
  password_hash text,
  redirect_url text,
  success_message text,
  submission_limit integer,
  settings_json jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, slug)
);

drop trigger if exists forms_updated on public.forms;
create trigger forms_updated before update on public.forms
  for each row execute function public.set_updated_at();

create index if not exists idx_forms_workspace_status
  on public.forms(workspace_id, status)
  where deleted_at is null;

alter table public.forms enable row level security;

drop policy if exists "forms read members" on public.forms;
create policy "forms read members"
  on public.forms for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "forms public read" on public.forms;
create policy "forms public read"
  on public.forms for select
  using (visibility = 'public' and status = 'published' and deleted_at is null);

drop policy if exists "forms write admins" on public.forms;
create policy "forms write admins"
  on public.forms for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 5. form_fields ----------------------------------------------------------
create table if not exists public.form_fields (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  position integer not null default 0,
  key text not null,
  label text not null,
  help_text text,
  field_type text not null
    check (field_type in (
      'text','textarea','email','phone','number','date','time','datetime',
      'select','multiselect','radio','checkbox','file','signature','rating','hidden','section_header'
    )),
  required boolean not null default false,
  options_json jsonb not null default '[]'::jsonb,
  validation_json jsonb not null default '{}'::jsonb,
  default_value text,
  unique (form_id, key)
);

create index if not exists idx_form_fields_form_position
  on public.form_fields(form_id, position);

alter table public.form_fields enable row level security;

drop policy if exists "form_fields read members" on public.form_fields;
create policy "form_fields read members"
  on public.form_fields for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "form_fields public read" on public.form_fields;
create policy "form_fields public read"
  on public.form_fields for select
  using (
    exists (
      select 1 from public.forms f
      where f.id = form_fields.form_id
        and f.visibility = 'public'
        and f.status = 'published'
        and f.deleted_at is null
    )
  );

drop policy if exists "form_fields write admins" on public.form_fields;
create policy "form_fields write admins"
  on public.form_fields for all
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 6. form_submissions ------------------------------------------------------
create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  submitter_user_id uuid references public.profiles(id) on delete set null,
  submitter_email text,
  submitter_name text,
  payload_json jsonb not null default '{}'::jsonb,
  source text,
  referrer_url text,
  ip_address text,
  user_agent text,
  status text not null default 'received'
    check (status in ('received','reviewed','converted','spam','deleted')),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_form_submissions_form
  on public.form_submissions(form_id, created_at desc);
create index if not exists idx_form_submissions_workspace_status
  on public.form_submissions(workspace_id, status);

alter table public.form_submissions enable row level security;

drop policy if exists "form_subs read members" on public.form_submissions;
create policy "form_subs read members"
  on public.form_submissions for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "form_subs public insert" on public.form_submissions;
create policy "form_subs public insert"
  on public.form_submissions for insert
  with check (
    exists (
      select 1 from public.forms f
      where f.id = form_submissions.form_id
        and f.visibility in ('public','password_protected')
        and f.status = 'published'
        and f.deleted_at is null
    )
  );

drop policy if exists "form_subs members insert" on public.form_submissions;
create policy "form_subs members insert"
  on public.form_submissions for insert
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "form_subs admin write" on public.form_submissions;
create policy "form_subs admin write"
  on public.form_submissions for update
  using (public.has_workspace_role(workspace_id, array['owner','admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['owner','admin','manager']));

-- 7. form_submission_files -------------------------------------------------
create table if not exists public.form_submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.form_submissions(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  field_key text not null,
  file_id uuid references public.files(id) on delete set null,
  external_file_id uuid references public.external_file_references(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_form_sub_files_submission
  on public.form_submission_files(submission_id);

alter table public.form_submission_files enable row level security;

drop policy if exists "form_sub_files read members" on public.form_submission_files;
create policy "form_sub_files read members"
  on public.form_submission_files for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "form_sub_files write members" on public.form_submission_files;
create policy "form_sub_files write members"
  on public.form_submission_files for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- 8. approval_requests (multi-step approval workflow) ----------------------
-- Sits alongside (does not replace) the simpler `approvals` table from 0011.
-- Use `approvals` for single-decision items; use this triplet when you need
-- ordered approvers or audited per-step decisions.
create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  request_type text not null,
  subject_entity_type text not null,
  subject_entity_id uuid not null,
  title text not null,
  description text,
  status text not null default 'pending'
    check (status in ('pending','in_review','approved','rejected','withdrawn','expired')),
  priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  requested_by uuid not null references public.profiles(id),
  due_at timestamptz,
  completed_at timestamptz,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists approval_requests_updated on public.approval_requests;
create trigger approval_requests_updated before update on public.approval_requests
  for each row execute function public.set_updated_at();

create index if not exists idx_approval_requests_workspace_status
  on public.approval_requests(workspace_id, status, created_at desc);
create index if not exists idx_approval_requests_subject
  on public.approval_requests(subject_entity_type, subject_entity_id);

alter table public.approval_requests enable row level security;

drop policy if exists "approval_requests read members" on public.approval_requests;
create policy "approval_requests read members"
  on public.approval_requests for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "approval_requests write members" on public.approval_requests;
create policy "approval_requests write members"
  on public.approval_requests for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 9. approval_steps --------------------------------------------------------
create table if not exists public.approval_steps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.approval_requests(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  step_order integer not null,
  approver_principal_type text not null
    check (approver_principal_type in ('user','role','group')),
  approver_principal_id text not null,
  required boolean not null default true,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','skipped')),
  decided_at timestamptz,
  unique (request_id, step_order)
);

create index if not exists idx_approval_steps_request
  on public.approval_steps(request_id, step_order);

alter table public.approval_steps enable row level security;

drop policy if exists "approval_steps read members" on public.approval_steps;
create policy "approval_steps read members"
  on public.approval_steps for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "approval_steps write members" on public.approval_steps;
create policy "approval_steps write members"
  on public.approval_steps for all
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

-- 10. approval_decisions ---------------------------------------------------
create table if not exists public.approval_decisions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.approval_requests(id) on delete cascade,
  step_id uuid references public.approval_steps(id) on delete set null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  decided_by uuid not null references public.profiles(id),
  decision text not null
    check (decision in ('approved','rejected','delegated','commented')),
  notes text,
  delegated_to uuid references public.profiles(id),
  decided_at timestamptz not null default now()
);

create index if not exists idx_approval_decisions_request_time
  on public.approval_decisions(request_id, decided_at desc);

alter table public.approval_decisions enable row level security;

drop policy if exists "approval_decisions read members" on public.approval_decisions;
create policy "approval_decisions read members"
  on public.approval_decisions for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "approval_decisions write members" on public.approval_decisions;
create policy "approval_decisions write members"
  on public.approval_decisions for insert
  with check (public.can_write_workspace(workspace_id));
