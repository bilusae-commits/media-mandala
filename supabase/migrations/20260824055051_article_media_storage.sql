insert into storage.buckets (id, name, public) values ('article-media','article-media',true) on conflict (id) do update set public = true;

drop policy if exists "article media public read" on storage.objects;
create policy "article media public read" on storage.objects for select to public using (bucket_id = 'article-media');

drop policy if exists "staff upload article media" on storage.objects;
create policy "staff upload article media" on storage.objects for insert to authenticated with check (bucket_id = 'article-media' and (is_admin() or is_editor()));

drop policy if exists "staff update article media" on storage.objects;
create policy "staff update article media" on storage.objects for update to authenticated using (bucket_id = 'article-media' and (is_admin() or is_editor())) with check (bucket_id = 'article-media' and (is_admin() or is_editor()));

drop policy if exists "staff delete article media" on storage.objects;
create policy "staff delete article media" on storage.objects for delete to authenticated using (bucket_id = 'article-media' and (is_admin() or is_editor()));
