-- A choir keeps the admin it already has. A new account cannot take over Coraxalia.
create or replace function public.guard_user_choir_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  other_admin uuid;
begin
  if new.role = 'admin' then
    if new.choir_id is null then
      raise exception 'An admin must belong to a choir';
    end if;

    select id into other_admin
    from public.users
    where choir_id = new.choir_id
      and role = 'admin'
      and id <> new.id
    limit 1;

    if other_admin is not null then
      raise exception 'This choir already has an admin';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_user_choir_membership on public.users;
create trigger guard_user_choir_membership
before insert or update of role, choir_id
on public.users
for each row
execute function public.guard_user_choir_membership();
