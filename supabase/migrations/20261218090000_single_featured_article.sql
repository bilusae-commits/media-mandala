-- Keep exactly one article marked as the editorial banner feature.
-- Only Admin may change the featured flag, and featured articles must have a cover image.

begin;

create unique index if not exists articles_single_featured_idx
  on public.articles (featured)
  where featured is true;

create or replace function public.enforce_single_featured_article()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.featured and not public.is_admin() then
      raise exception 'Hanya Admin yang dapat memilih artikel unggulan.';
    end if;
  elsif new.featured is distinct from old.featured and not public.is_admin() then
    raise exception 'Hanya Admin yang dapat mengubah artikel unggulan.';
  end if;

  if new.featured then
    if nullif(btrim(new.cover_image_url), '') is null then
      raise exception 'Artikel unggulan wajib memiliki gambar sampul.';
    end if;

    update public.articles
       set featured = false
     where featured is true
       and id <> new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists articles_single_featured_guard on public.articles;
create trigger articles_single_featured_guard
before insert or update of featured, cover_image_url
on public.articles
for each row
execute function public.enforce_single_featured_article();

commit;
