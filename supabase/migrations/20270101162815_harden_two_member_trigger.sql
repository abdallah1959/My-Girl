create or replace function private.enforce_two_members_per_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_count integer;
begin
  -- Serialize membership changes for the destination space. This prevents
  -- two concurrent inserts from both observing a count of one and admitting
  -- a third member.
  perform 1
  from public.spaces
  where id = new.space_id
  for update;

  if tg_op = 'UPDATE' then
    select count(*) into member_count
    from public.space_members
    where space_id = new.space_id
      and user_id <> old.user_id;
  else
    select count(*) into member_count
    from public.space_members
    where space_id = new.space_id;
  end if;

  if member_count >= 2 then
    raise exception 'This private space is limited to two members'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_two_members_per_space() from public, anon, authenticated;
