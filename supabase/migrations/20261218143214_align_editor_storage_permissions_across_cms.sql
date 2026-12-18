-- Align Admin/Editor permissions for all Supabase Storage buckets used by CMS.
-- Editors may manage unreferenced files, but cannot overwrite/delete assets
-- referenced by published content or active public homepage/category content.
-- Admins retain full staff access.

CREATE OR REPLACE FUNCTION public.editor_can_manage_storage_asset(p_bucket_id text, p_object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $function$
  SELECT CASE p_bucket_id
    WHEN 'article-media' THEN NOT EXISTS (
      SELECT 1
      FROM public.article_media am
      JOIN public.articles a ON a.id = am.article_id
      WHERE a.status = 'published'
        AND (
          am.storage_path = p_object_name
          OR strpos(coalesce(am.file_url, ''), p_object_name) > 0
          OR strpos(coalesce(am.image_url, ''), p_object_name) > 0
          OR strpos(coalesce(a.cover_image_url, ''), p_object_name) > 0
          OR strpos(coalesce(a.content, ''), p_object_name) > 0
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

REVOKE ALL ON FUNCTION public.editor_can_manage_storage_asset(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.editor_can_manage_storage_asset(text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.editor_can_manage_storage_asset(text, text) TO authenticated;

DROP POLICY IF EXISTS "staff upload article media" ON storage.objects;
CREATE POLICY "staff upload article media" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'article-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff update article media" ON storage.objects;
CREATE POLICY "staff update article media" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'article-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
)
WITH CHECK (
  bucket_id = 'article-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff delete article media" ON storage.objects;
CREATE POLICY "staff delete article media" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'article-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff upload mandala media" ON storage.objects;
CREATE POLICY "staff upload mandala media" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'mandala-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff update mandala media" ON storage.objects;
CREATE POLICY "staff update mandala media" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'mandala-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
)
WITH CHECK (
  bucket_id = 'mandala-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff delete mandala media" ON storage.objects;
CREATE POLICY "staff delete mandala media" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'mandala-media'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff upload podcast audio" ON storage.objects;
CREATE POLICY "staff upload podcast audio" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'podcast-audio'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff update podcast audio" ON storage.objects;
CREATE POLICY "staff update podcast audio" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'podcast-audio'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
)
WITH CHECK (
  bucket_id = 'podcast-audio'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);

DROP POLICY IF EXISTS "staff delete podcast audio" ON storage.objects;
CREATE POLICY "staff delete podcast audio" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'podcast-audio'
  AND (public.is_admin() OR (public.is_editor() AND public.editor_can_manage_storage_asset(bucket_id, name)))
);
