drop policy if exists "staff manage article media" on public.article_media;
create policy "staff manage article media" on public.article_media for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "staff upload article media" on storage.objects;
create policy "staff upload article media" on storage.objects for insert to authenticated with check ((bucket_id = 'article-media') and is_staff());

drop policy if exists "staff update article media" on storage.objects;
create policy "staff update article media" on storage.objects for update to authenticated using ((bucket_id = 'article-media') and is_staff()) with check ((bucket_id = 'article-media') and is_staff());

drop policy if exists "staff upload mandala media" on storage.objects;
create policy "staff upload mandala media" on storage.objects for insert to authenticated with check ((bucket_id = 'mandala-media') and is_staff());

drop policy if exists "staff update mandala media" on storage.objects;
create policy "staff update mandala media" on storage.objects for update to authenticated using ((bucket_id = 'mandala-media') and is_staff()) with check ((bucket_id = 'mandala-media') and is_staff());

drop policy if exists "staff upload podcast audio" on storage.objects;
create policy "staff upload podcast audio" on storage.objects for insert to authenticated with check ((bucket_id = 'podcast-audio') and is_staff());

drop policy if exists "staff update podcast audio" on storage.objects;
create policy "staff update podcast audio" on storage.objects for update to authenticated using ((bucket_id = 'podcast-audio') and is_staff()) with check ((bucket_id = 'podcast-audio') and is_staff());
