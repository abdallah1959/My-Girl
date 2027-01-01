create or replace function private.enforce_two_members_per_space()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare member_count integer;
begin
  perform 1 from public.spaces where id = new.space_id for update;
  select count(*) into member_count from public.space_members
  where space_id = new.space_id and (tg_op = 'INSERT' or user_id <> old.user_id);
  if member_count >= 2 then
    raise exception 'This private space is limited to two members' using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_two_members_per_space on public.space_members;
create trigger enforce_two_members_per_space before insert or update of space_id, user_id
on public.space_members for each row execute function private.enforce_two_members_per_space();
revoke all on function private.enforce_two_members_per_space() from public, anon, authenticated;
