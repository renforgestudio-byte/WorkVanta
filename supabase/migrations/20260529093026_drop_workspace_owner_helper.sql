-- Remove the temporary ownership helper and express bootstrap membership checks
-- directly through RLS-visible workspaces rows.

drop policy if exists "members read same workspace" on public.workspace_members;
create policy "members read same workspace"
  on public.workspace_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_workspace_member(workspace_id)
  );

drop policy if exists "members insert by admin" on public.workspace_members;
create policy "members insert by admin"
  on public.workspace_members for insert
  to authenticated
  with check (
    public.can_manage_workspace(workspace_id)
    or (
      user_id = auth.uid()
      and role = 'owner'::public.workspace_role
      and invited_by is null
      and exists (
        select 1
        from public.workspaces w
        where w.id = workspace_members.workspace_id
          and w.owner_id = auth.uid()
      )
    )
  );

drop function if exists public.is_workspace_owner(uuid);
