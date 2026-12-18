create table if not exists public.article_media (id uuid primary key default gen_random_uuid(), article_id uuid not null references public.articles(id) on delete cascade, file_url text not null, storage_path text, caption text, alt_text text, sort_order integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists article_media_article_id_idx on public.article_media(article_id, sort_order);
alter table public.article_media enable row level security;
drop policy if exists "public read article media" on public.article_media;
create policy "public read article media" on public.article_media for select to anon, authenticated using (exists (select 1 from public.articles a where a.id = article_id and a.status = 'published'));
drop policy if exists "staff manage article media" on public.article_media;
create policy "staff manage article media" on public.article_media for all to authenticated using (is_admin() or is_editor()) with check (is_admin() or is_editor());
