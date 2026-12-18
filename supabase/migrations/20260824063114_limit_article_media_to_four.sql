create or replace function public.enforce_article_media_limit() returns trigger language plpgsql as $$ begin if (select count(*) from public.article_media where article_id = new.article_id) >= 4 then raise exception 'An article may contain at most 4 support photos'; end if; return new; end; $$;
drop trigger if exists article_media_limit_trigger on public.article_media;
create trigger article_media_limit_trigger before insert on public.article_media for each row execute function public.enforce_article_media_limit();
