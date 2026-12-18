-- Protect Mandala media used by published content from Editor updates/deletes.
-- Admins retain full access. Editors can manage only unreferenced assets.

DROP POLICY IF EXISTS "staff delete mandala media" ON storage.objects;
CREATE POLICY "staff delete mandala media"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'mandala-media'
  AND (
    public.is_admin()
    OR (
      public.is_editor()
      AND NOT EXISTS (
        SELECT 1 FROM public.articles a
        WHERE a.status = 'published'
          AND (
            strpos(coalesce(a.cover_image_url, ''), objects.name) > 0
            OR strpos(coalesce(a.content, ''), objects.name) > 0
          )
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.status = 'published'
          AND strpos(coalesce(v.thumbnail_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.podcasts p
        WHERE p.status = 'published'
          AND strpos(coalesce(p.cover_image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.playlists p
        WHERE p.status = 'published'
          AND strpos(coalesce(p.cover_image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.is_active = true
          AND strpos(coalesce(c.image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_banners b
        WHERE b.is_active = true
          AND (
            strpos(coalesce(b.image_url, ''), objects.name) > 0
            OR strpos(coalesce(b.image_key, ''), objects.name) > 0
          )
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_settings h
        WHERE
          strpos(coalesce(h.hero_image_main, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_secondary, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_tertiary, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_overlay_image, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_main_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_secondary_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_tertiary_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_overlay_image_key, ''), objects.name) > 0
      )
    )
  )
);

DROP POLICY IF EXISTS "staff update mandala media" ON storage.objects;
CREATE POLICY "staff update mandala media"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'mandala-media'
  AND (
    public.is_admin()
    OR (
      public.is_editor()
      AND NOT EXISTS (
        SELECT 1 FROM public.articles a
        WHERE a.status = 'published'
          AND (
            strpos(coalesce(a.cover_image_url, ''), objects.name) > 0
            OR strpos(coalesce(a.content, ''), objects.name) > 0
          )
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.videos v
        WHERE v.status = 'published'
          AND strpos(coalesce(v.thumbnail_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.podcasts p
        WHERE p.status = 'published'
          AND strpos(coalesce(p.cover_image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.playlists p
        WHERE p.status = 'published'
          AND strpos(coalesce(p.cover_image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.is_active = true
          AND strpos(coalesce(c.image_url, ''), objects.name) > 0
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_banners b
        WHERE b.is_active = true
          AND (
            strpos(coalesce(b.image_url, ''), objects.name) > 0
            OR strpos(coalesce(b.image_key, ''), objects.name) > 0
          )
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.homepage_settings h
        WHERE
          strpos(coalesce(h.hero_image_main, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_secondary, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_tertiary, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_overlay_image, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_main_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_secondary_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_image_tertiary_key, ''), objects.name) > 0
          OR strpos(coalesce(h.hero_overlay_image_key, ''), objects.name) > 0
      )
    )
  )
)
WITH CHECK (bucket_id = 'mandala-media' AND (public.is_admin() OR public.is_editor()));
