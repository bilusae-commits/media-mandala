-- Include published article content and cover references even when an
-- article_media metadata row is absent. This prevents direct Storage API
-- operations from bypassing published-article media protection.

CREATE OR REPLACE FUNCTION public.editor_can_manage_storage_asset(p_bucket_id text, p_object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $function$
  SELECT CASE p_bucket_id
    WHEN 'article-media' THEN
      NOT EXISTS (
        SELECT 1 FROM public.articles a
        WHERE a.status = 'published'
          AND (
            strpos(coalesce(a.cover_image_url, ''), p_object_name) > 0
            OR strpos(coalesce(a.content, ''), p_object_name) > 0
          )
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.article_media am
        JOIN public.articles a ON a.id = am.article_id
        WHERE a.status = 'published'
          AND (
            am.storage_path = p_object_name
            OR strpos(coalesce(am.file_url, ''), p_object_name) > 0
            OR strpos(coalesce(am.image_url, ''), p_object_name) > 0
          )
      )
    WHEN 'mandala-media' THEN
      NOT EXISTS (
        SELECT 1 FROM public.articles a
        WHERE a.status = 'published'
          AND (strpos(coalesce(a.cover_image_url, ''), p_object_name) > 0
            OR strpos(coalesce(a.content, ''), p_object_name) > 0)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.status = 'published'
          AND strpos(coalesce(v.thumbnail_url, ''), p_object_name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.podcasts p
        WHERE p.status = 'published'
          AND (strpos(coalesce(p.cover_image_url, ''), p_object_name) > 0
            OR strpos(coalesce(p.audio_url, ''), p_object_name) > 0)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.playlists p
        WHERE p.status = 'published'
          AND strpos(coalesce(p.cover_image_url, ''), p_object_name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.is_active = true
          AND strpos(coalesce(c.image_url, ''), p_object_name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_banners b
        WHERE b.is_active = true
          AND (strpos(coalesce(b.image_url, ''), p_object_name) > 0
            OR strpos(coalesce(b.image_key, ''), p_object_name) > 0)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_settings h
        WHERE strpos(coalesce(h.hero_image_main, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_image_secondary, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_image_tertiary, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_overlay_image, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_image_main_key, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_image_secondary_key, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_image_tertiary_key, ''), p_object_name) > 0
          OR strpos(coalesce(h.hero_overlay_image_key, ''), p_object_name) > 0
      )
    WHEN 'podcast-audio' THEN NOT EXISTS (
      SELECT 1 FROM public.podcasts p
      WHERE p.status = 'published'
        AND strpos(coalesce(p.audio_url, ''), p_object_name) > 0
    )
    ELSE false
  END;
$function$;
