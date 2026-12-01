-- Shared RSVPs for schedule + DB concerts (event_key = schedule id or concert uuid)

create table if not exists public.event_rsvps (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  event_key text not null,
  user_id uuid not null references public.users(id) on delete cascade,
  attending boolean not null,
  responded_at timestamptz not null default now(),
  unique (choir_id, event_key, user_id)
);

create index if not exists event_rsvps_choir_event_idx
  on public.event_rsvps (choir_id, event_key);

alter table public.event_rsvps enable row level security;

drop policy if exists "Choir members read event rsvps" on public.event_rsvps;
create policy "Choir members read event rsvps"
  on public.event_rsvps for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Members insert own event rsvp" on public.event_rsvps;
create policy "Members insert own event rsvp"
  on public.event_rsvps for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and choir_id = public.current_user_choir_id()
  );

drop policy if exists "Members update own event rsvp" on public.event_rsvps;
create policy "Members update own event rsvp"
  on public.event_rsvps for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and choir_id = public.current_user_choir_id()
  );

-- Allow any choir member to insert missing schedule concerts (so RSVPs can sync)
drop policy if exists "Members insert choir concerts" on public.concerts;
create policy "Members insert choir concerts"
  on public.concerts for insert
  to authenticated
  with check (choir_id = public.current_user_choir_id());
