-- Security hardening: stop trigger-only / admin-only SECURITY DEFINER functions
-- from being callable through the PostgREST RPC endpoint by anon/authenticated.
--
-- Flagged by the Supabase security advisor (lints 0028/0029). Trigger functions
-- still fire on their tables (triggers don't require the caller to hold EXECUTE),
-- and `seed_super_admin` is only ever invoked through the service-role admin
-- client (which bypasses GRANTs), so revoking these is safe.
--
-- DELIBERATELY NOT REVOKED (the app/RLS depend on them):
--   * is_workspace_member / can_manage_workspace / can_write_workspace /
--     has_workspace_role / is_super_admin  — used inside RLS policies;
--     `authenticated` must keep EXECUTE or row access breaks.
--   * create_workspace_with_owner — intentionally callable by authenticated;
--     validated internally via auth.uid().
--   * log_audit — the app calls it from authenticated server actions
--     (recordAudit), so authenticated keeps EXECUTE; only anon/public are
--     stripped below.

-- Admin-only (service role): the critical privilege-escalation surface.
revoke execute on function public.seed_super_admin(text)
  from anon, authenticated, public;

-- Trigger-only functions — no legitimate direct RPC caller.
revoke execute on function public.handle_new_user()
  from anon, authenticated, public;
revoke execute on function public.set_updated_at()
  from anon, authenticated, public;
revoke execute on function public.prevent_super_admin_self_elevation()
  from anon, authenticated, public;
revoke execute on function public.rls_auto_enable()
  from anon, authenticated, public;
revoke execute on function public.seed_default_ai_usage_limit()
  from anon, authenticated, public;
revoke execute on function public.audit_healthcare_message()
  from anon, authenticated, public;

-- Usage metering — not called via app RPC; invoked internally / service role.
revoke execute on function public.consume_ai_usage(
  uuid, text, text, text, integer, bigint, integer
) from anon, authenticated, public;

-- Audit writer — keep authenticated (recordAudit), remove the anonymous surface.
revoke execute on function public.log_audit(uuid, text, text, jsonb)
  from anon, public;
