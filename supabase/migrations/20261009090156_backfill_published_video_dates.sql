update public.videos set published_at = coalesce(created_at, now()) where status = 'published' and published_at is null;
