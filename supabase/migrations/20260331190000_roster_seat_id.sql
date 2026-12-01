-- Link real users to a fixed hemicycle seat (placeholder until claimed)

alter table public.users
  add column if not exists roster_seat_id text;

create index if not exists users_roster_seat_id_idx
  on public.users (choir_id, roster_seat_id);
