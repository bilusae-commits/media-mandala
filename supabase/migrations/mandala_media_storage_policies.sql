-- MANDALA MEDIA STORAGE — legacy bucket bootstrap helper.
--
-- IMPORTANT:
-- This file is retained for reference/compatibility only. It is NOT a timestamped
-- migration and must not be used to grant staff permissions.
-- The previous broad Editor UPDATE policy has been removed because it could
-- bypass the current published-content media protections.
--
-- Apply the timestamped migrations in order to establish current Admin/Editor
-- permissions. This helper only ensures the public bucket and public read policy.

insert into storage.buckets (id, name, public)
values ('mandala-media', 'mandala-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "mandala media public read" on storage.objects;
drop policy if exists "mandala media staff upload" on storage.objects;
drop policy if exists "mandala media staff update" on storage.objects;
drop policy if exists "mandala media admin delete" on storage.objects;

create policy "mandala media public read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'mandala-media');

-- Do not add INSERT / UPDATE / DELETE policies here.
-- Current role-aware policies are defined by the timestamped CMS migrations.
