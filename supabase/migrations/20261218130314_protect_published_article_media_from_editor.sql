CREATE OR REPLACE FUNCTION public.enforce_editor_article_media_permissions()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  old_article_status text;
  new_article_status text;
BEGIN
  IF public.is_editor() THEN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
      SELECT a.status
        INTO old_article_status
        FROM public.articles AS a
       WHERE a.id = OLD.article_id;

      IF old_article_status = 'published' THEN
        RAISE EXCEPTION 'Editor tidak dapat mengubah media artikel yang sudah terbit.'
          USING ERRCODE = '42501';
      END IF;
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
      SELECT a.status
        INTO new_article_status
        FROM public.articles AS a
       WHERE a.id = NEW.article_id;

      IF new_article_status = 'published' THEN
        RAISE EXCEPTION 'Editor tidak dapat menambahkan atau memindahkan media ke artikel yang sudah terbit.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS enforce_editor_article_media_permissions ON public.article_media;

CREATE TRIGGER enforce_editor_article_media_permissions
BEFORE INSERT OR UPDATE OR DELETE
ON public.article_media
FOR EACH ROW
EXECUTE FUNCTION public.enforce_editor_article_media_permissions();
