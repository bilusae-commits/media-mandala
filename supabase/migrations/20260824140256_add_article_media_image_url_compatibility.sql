alter table public.article_media add column if not exists image_url text generated always as (file_url) stored;
