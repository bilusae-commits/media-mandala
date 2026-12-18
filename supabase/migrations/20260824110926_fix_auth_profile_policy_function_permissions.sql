-- Fix the login/profile 403 introduced by the tightened function permissions.
-- These functions are used inside RLS policies for authenticated CMS users.
-- They perform only role checks and do not expose table data directly.
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_editor() to authenticated;
grant execute on function public.is_staff() to authenticated;

-- Keep signup/trigger and trigger-only functions non-callable by API roles.
revoke execute on function public.handle_new_user() from anon, authenticated;
revoke execute on function public.protect_profile_role() from anon, authenticated;
revoke execute on function public.protect_editor_content_status() from anon, authenticated;
