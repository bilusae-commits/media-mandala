update public.homepage_settings set hero_title=replace(hero_title, chr(92)||'n', chr(10)), updated_at=now() where id=1;
