-- Meta Lead Ads: a stable lookup column for page_id → workspace_id.
-- We already store the page id under integration_connections.metadata, but
-- looking up by JSON path on every webhook is fragile and slow.
-- This unique-per-page mapping table is the source of truth.

create table if not exists public.meta_page_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  page_id text not null unique,
  form_id text,
  page_name text,
  last_seen_at timestamptz default now(),
  created_at timestamptz default now()
);

create index if not exists idx_meta_page_links_workspace
  on public.meta_page_links(workspace_id);

alter table public.meta_page_links enable row level security;

drop policy if exists "meta_page_links read" on public.meta_page_links;
create policy "meta_page_links read"
  on public.meta_page_links for select
  using (public.is_workspace_member(workspace_id));

drop policy if exists "meta_page_links write" on public.meta_page_links;
create policy "meta_page_links write"
  on public.meta_page_links for all
  using (public.can_manage_workspace(workspace_id))
  with check (public.can_manage_workspace(workspace_id));
