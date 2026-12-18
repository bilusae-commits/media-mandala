create or replace function public.get_my_profile()
returns table (
  id uuid,
  full_name text,
  role text,
  avatar_url text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.role, p.avatar_url, p.created_at, p.updated_at
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;
revoke all on function public.get_my_profile() from public;
grant execute on function public.get_my_profile() to authenticated;
