-- Least-privilege access and RLS for independent homepage advertising banners.
revoke all privileges on table public.homepage_banners from anon;
grant select on table public.homepage_banners to anon;
revoke all privileges on table public.homepage_banners from authenticated;
grant select, insert, update, delete on table public.homepage_banners to authenticated;

drop policy if exists "Public can read active homepage banners" on public.homepage_banners;
drop policy if exists "Admins manage homepage banners" on public.homepage_banners;
drop policy if exists "Read active banners or all as admin" on public.homepage_banners;
drop policy if exists "Public read active homepage banners" on public.homepage_banners;
drop policy if exists "Staff read homepage banners" on public.homepage_banners;
drop policy if exists "Admins insert homepage banners" on public.homepage_banners;
drop policy if exists "Admins update homepage banners" on public.homepage_banners;
drop policy if exists "Admins delete homepage banners" on public.homepage_banners;

create policy "Public read active homepage banners" on public.homepage_banners
for select to anon using (is_active = true);
create policy "Staff read homepage banners" on public.homepage_banners
for select to authenticated using (is_active = true or public.is_admin());
create policy "Admins insert homepage banners" on public.homepage_banners
for insert to authenticated with check (public.is_admin());
create policy "Admins update homepage banners" on public.homepage_banners
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete homepage banners" on public.homepage_banners
for delete to authenticated using (public.is_admin());
