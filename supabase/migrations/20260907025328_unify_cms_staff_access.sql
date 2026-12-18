drop policy if exists "Admin can manage about page" on public.about_page;
create policy "Staff can manage about page" on public.about_page for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage articles" on public.articles;
create policy "staff manage articles" on public.articles for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage categories" on public.categories;
create policy "staff manage categories" on public.categories for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "Admin can manage homepage settings" on public.homepage_settings;
create policy "Staff can manage homepage settings" on public.homepage_settings for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage media" on public.media;
create policy "staff manage media" on public.media for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage playlists" on public.playlists;
create policy "staff manage playlists" on public.playlists for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage podcasts" on public.podcasts;
create policy "staff manage podcasts" on public.podcasts for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin manage videos" on public.videos;
create policy "staff manage videos" on public.videos for all to authenticated using (is_staff()) with check (is_staff());

drop policy if exists "admin delete article media" on storage.objects;
create policy "staff delete article media" on storage.objects for delete to authenticated using ((bucket_id = 'article-media') and is_staff());

drop policy if exists "admin delete mandala media" on storage.objects;
create policy "staff delete mandala media" on storage.objects for delete to authenticated using ((bucket_id = 'mandala-media') and is_staff());
