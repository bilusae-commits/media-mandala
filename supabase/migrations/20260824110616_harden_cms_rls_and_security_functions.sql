-- Remove editor delete privileges: deletion is Admin-only.
drop policy if exists "editor delete articles" on public.articles;
drop policy if exists "editor delete videos" on public.videos;
drop policy if exists "editor delete playlists" on public.playlists;
drop policy if exists "editor delete podcasts" on public.podcasts;
drop policy if exists "editor delete media" on public.media;

-- Storage deletion is Admin-only in both media buckets.
drop policy if exists "staff delete article media" on storage.objects;
drop policy if exists "staff delete mandala media" on storage.objects;
create policy "admin delete article media" on storage.objects for delete to authenticated
using (bucket_id='article-media' and public.is_admin());
create policy "admin delete mandala media" on storage.objects for delete to authenticated
using (bucket_id='mandala-media' and public.is_admin());

-- Harden mutable search_path on security-sensitive functions.
alter function public.set_updated_at() set search_path = public;
alter function public.handle_video_publish() set search_path = public;
alter function public.enforce_article_media_limit() set search_path = public;
alter function public.handle_new_user() set search_path = public;
alter function public.is_admin() set search_path = public;
alter function public.is_editor() set search_path = public;
alter function public.is_staff() set search_path = public;
alter function public.protect_editor_content_status() set search_path = public;
alter function public.protect_profile_role() set search_path = public;

-- These helper/trigger functions are not intended to be callable through PostgREST.
revoke execute on function public.handle_new_user() from anon, authenticated;
revoke execute on function public.is_admin() from anon, authenticated;
revoke execute on function public.is_editor() from anon, authenticated;
revoke execute on function public.is_staff() from anon, authenticated;
revoke execute on function public.protect_editor_content_status() from anon, authenticated;
revoke execute on function public.protect_profile_role() from anon, authenticated;
revoke execute on function public.set_updated_at() from anon, authenticated;
revoke execute on function public.handle_video_publish() from anon, authenticated;
revoke execute on function public.enforce_article_media_limit() from anon, authenticated;

-- Keep internal execution available to database roles/triggers without exposing RPC endpoints.
grant execute on function public.set_updated_at() to postgres;
grant execute on function public.handle_video_publish() to postgres;
grant execute on function public.enforce_article_media_limit() to postgres;
grant execute on function public.handle_new_user() to postgres;
grant execute on function public.is_admin() to postgres;
grant execute on function public.is_editor() to postgres;
grant execute on function public.is_staff() to postgres;
grant execute on function public.protect_editor_content_status() to postgres;
grant execute on function public.protect_profile_role() to postgres;

