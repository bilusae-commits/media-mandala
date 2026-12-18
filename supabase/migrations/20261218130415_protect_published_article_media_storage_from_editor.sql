DROP POLICY IF EXISTS "staff delete article media" ON storage.objects;

CREATE POLICY "staff delete article media"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'article-media'
  AND (
    public.is_admin()
    OR (
      public.is_editor()
      AND NOT EXISTS (
        SELECT 1
        FROM public.article_media AS am
        JOIN public.articles AS a ON a.id = am.article_id
        WHERE am.storage_path = objects.name
          AND a.status = 'published'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.articles AS a
        WHERE a.status = 'published'
          AND POSITION(objects.name IN COALESCE(a.cover_image_url, '')) > 0
      )
    )
  )
);

DROP POLICY IF EXISTS "staff update article media" ON storage.objects;

CREATE POLICY "staff update article media"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'article-media'
  AND (
    public.is_admin()
    OR (
      public.is_editor()
      AND NOT EXISTS (
        SELECT 1
        FROM public.article_media AS am
        JOIN public.articles AS a ON a.id = am.article_id
        WHERE am.storage_path = objects.name
          AND a.status = 'published'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.articles AS a
        WHERE a.status = 'published'
          AND POSITION(objects.name IN COALESCE(a.cover_image_url, '')) > 0
      )
    )
  )
)
WITH CHECK (
  bucket_id = 'article-media'
  AND (
    public.is_admin()
    OR (
      public.is_editor()
      AND NOT EXISTS (
        SELECT 1
        FROM public.article_media AS am
        JOIN public.articles AS a ON a.id = am.article_id
        WHERE am.storage_path = objects.name
          AND a.status = 'published'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.articles AS a
        WHERE a.status = 'published'
          AND POSITION(objects.name IN COALESCE(a.cover_image_url, '')) > 0
      )
    )
  )
);
