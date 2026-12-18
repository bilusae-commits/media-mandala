-- Editors may manage content drafts and metadata, but only administrators
-- may publish content or change featured placement. Enforced server-side.
CREATE OR REPLACE FUNCTION public.enforce_editor_content_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  actor_role text;
BEGIN
  SELECT p.role
    INTO actor_role
    FROM public.profiles AS p
   WHERE p.id = auth.uid();

  IF actor_role = 'editor' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.status = 'published' THEN
        RAISE EXCEPTION 'Only administrators can publish content'
          USING ERRCODE = '42501';
      END IF;
      IF COALESCE(NEW.featured, false) THEN
        RAISE EXCEPTION 'Only administrators can set featured content'
          USING ERRCODE = '42501';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.status IS DISTINCT FROM OLD.status
         AND NEW.status = 'published' THEN
        RAISE EXCEPTION 'Only administrators can publish content'
          USING ERRCODE = '42501';
      END IF;
      IF NEW.featured IS DISTINCT FROM OLD.featured THEN
        RAISE EXCEPTION 'Only administrators can change featured content'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.articles;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE ON public.articles
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.videos;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE ON public.videos
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.playlists;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE ON public.playlists
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.podcasts;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE ON public.podcasts
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();
