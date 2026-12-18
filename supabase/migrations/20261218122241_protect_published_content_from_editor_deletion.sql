-- Editors cannot delete already-published records. The rule is enforced
-- server-side for all public content tables, including direct API requests.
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
    IF TG_OP = 'DELETE' THEN
      IF OLD.status = 'published' THEN
        RAISE EXCEPTION 'Only administrators can delete published content'
          USING ERRCODE = '42501';
      END IF;
      RETURN OLD;
    ELSIF TG_OP = 'INSERT' THEN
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

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.articles;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE OR DELETE ON public.articles
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.videos;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE OR DELETE ON public.videos
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.playlists;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE OR DELETE ON public.playlists
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();

DROP TRIGGER IF EXISTS enforce_editor_content_permissions ON public.podcasts;
CREATE TRIGGER enforce_editor_content_permissions
BEFORE INSERT OR UPDATE OR DELETE ON public.podcasts
FOR EACH ROW EXECUTE FUNCTION public.enforce_editor_content_permissions();
