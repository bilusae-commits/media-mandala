create table if not exists public.homepage_banners (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  image_key text not null,
  target_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint homepage_banners_image_url_nonempty check (length(trim(image_url)) > 0),
  constraint homepage_banners_image_key_nonempty check (length(trim(image_key)) > 0)
);
create index if not exists homepage_banners_active_order_idx on public.homepage_banners (sort_order, created_at) where is_active = true;
alter table public.homepage_banners enable row level security;
grant select on public.homepage_banners to anon, authenticated;
grant insert, update, delete on public.homepage_banners to authenticated;
drop policy if exists "Public can read active homepage banners" on public.homepage_banners;
create policy "Public can read active homepage banners" on public.homepage_banners for select to anon, authenticated using (is_active = true or public.is_admin());
drop policy if exists "Admins manage homepage banners" on public.homepage_banners;
create policy "Admins manage homepage banners" on public.homepage_banners for all to authenticated using (public.is_admin()) with check (public.is_admin());
