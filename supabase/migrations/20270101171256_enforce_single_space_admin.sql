create unique index if not exists space_members_one_admin_per_space
on public.space_members (space_id)
where role = 'admin';
