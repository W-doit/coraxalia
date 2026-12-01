-- Coraxalia initial schema for project twvvpnysuevspkfvxnwu

create extension if not exists "pgcrypto";

-- Core
create table if not exists public.choirs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  email text not null,
  role text check (role is null or role in ('admin', 'member', 'director')),
  choir_id uuid references public.choirs(id) on delete set null,
  nombre text,
  cuerda text check (
    cuerda is null or cuerda in (
      'soprano1', 'soprano2', 'contraalto1', 'contraalto2',
      'tenor1', 'tenor2', 'bajo1', 'bajo2'
    )
  ),
  localidad text,
  fecha_nacimiento date,
  image_url text,
  fecha_ingreso timestamptz not null default now()
);

create table if not exists public.configuration (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  theme_color text not null default '#f97316',
  logo_url text default ''
);

create table if not exists public.choir_info (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null unique references public.choirs(id) on delete cascade,
  name text,
  founded text,
  description text,
  director_name text,
  director_bio text,
  director_image text,
  rehearsal_day text,
  rehearsal_time text,
  rehearsal_location text,
  rehearsal_address text,
  rules jsonb not null default '[]'::jsonb
);

create table if not exists public.choir_board (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  name text not null,
  position text,
  image text,
  order_index int not null default 0
);

create table if not exists public.concerts (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  title text not null,
  description text,
  venue text,
  address text,
  location text,
  repertoire text,
  is_cancelled boolean not null default false,
  date timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.concert_attendance (
  id uuid primary key default gen_random_uuid(),
  concert_id uuid not null references public.concerts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  attending boolean not null,
  responded_at timestamptz not null default now(),
  unique (concert_id, user_id)
);

-- Rename FK so PostgREST embed attendance_user_rel works
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'concert_attendance_user_id_fkey'
  ) then
    alter table public.concert_attendance
      drop constraint concert_attendance_user_id_fkey;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'attendance_user_rel'
  ) then
    alter table public.concert_attendance
      add constraint attendance_user_rel
      foreign key (user_id) references public.users(id) on delete cascade;
  end if;
end $$;

create table if not exists public.rehearsals (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  date timestamptz not null,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  title text not null,
  content text,
  created_at timestamptz not null default now()
);

create table if not exists public.choir_members (
  user_id uuid not null references public.users(id) on delete cascade,
  choir_id uuid not null references public.choirs(id) on delete cascade,
  primary key (user_id, choir_id)
);

-- Indexes
create index if not exists users_choir_id_idx on public.users(choir_id);
create index if not exists concerts_choir_id_idx on public.concerts(choir_id);
create index if not exists concert_attendance_concert_id_idx on public.concert_attendance(concert_id);
create index if not exists rehearsals_choir_id_idx on public.rehearsals(choir_id);
create index if not exists announcements_choir_id_idx on public.announcements(choir_id);
create index if not exists choir_board_choir_id_idx on public.choir_board(choir_id);
create index if not exists choir_members_choir_id_idx on public.choir_members(choir_id);

-- RLS
alter table public.choirs enable row level security;
alter table public.users enable row level security;
alter table public.configuration enable row level security;
alter table public.choir_info enable row level security;
alter table public.choir_board enable row level security;
alter table public.concerts enable row level security;
alter table public.concert_attendance enable row level security;
alter table public.rehearsals enable row level security;
alter table public.announcements enable row level security;
alter table public.choir_members enable row level security;

-- Helper: current user's choir_id
create or replace function public.current_user_choir_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select choir_id from public.users where id = auth.uid();
$$;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and role = 'admin'
  );
$$;

-- choirs
drop policy if exists "Authenticated can read choirs" on public.choirs;
create policy "Authenticated can read choirs"
  on public.choirs for select
  to authenticated
  using (true);

drop policy if exists "Authenticated can create choirs" on public.choirs;
create policy "Authenticated can create choirs"
  on public.choirs for insert
  to authenticated
  with check (true);

drop policy if exists "Admins can update own choir" on public.choirs;
create policy "Admins can update own choir"
  on public.choirs for update
  to authenticated
  using (id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (id = public.current_user_choir_id() and public.current_user_is_admin());

-- users
drop policy if exists "Users can read profiles" on public.users;
create policy "Users can read profiles"
  on public.users for select
  to authenticated
  using (
    id = auth.uid()
    or choir_id = public.current_user_choir_id()
    or public.current_user_is_admin()
  );

drop policy if exists "Users can insert own profile" on public.users;
create policy "Users can insert own profile"
  on public.users for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- configuration
drop policy if exists "Users manage own configuration" on public.configuration;
create policy "Users manage own configuration"
  on public.configuration for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- choir_info
drop policy if exists "Members read choir_info" on public.choir_info;
create policy "Members read choir_info"
  on public.choir_info for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins write choir_info" on public.choir_info;
create policy "Admins write choir_info"
  on public.choir_info for insert
  to authenticated
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

drop policy if exists "Admins update choir_info" on public.choir_info;
create policy "Admins update choir_info"
  on public.choir_info for update
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

-- choir_board
drop policy if exists "Members read choir_board" on public.choir_board;
create policy "Members read choir_board"
  on public.choir_board for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins manage choir_board" on public.choir_board;
create policy "Admins manage choir_board"
  on public.choir_board for all
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

-- concerts
drop policy if exists "Members read concerts" on public.concerts;
create policy "Members read concerts"
  on public.concerts for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins insert concerts" on public.concerts;
create policy "Admins insert concerts"
  on public.concerts for insert
  to authenticated
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

drop policy if exists "Admins update concerts" on public.concerts;
create policy "Admins update concerts"
  on public.concerts for update
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

drop policy if exists "Admins delete concerts" on public.concerts;
create policy "Admins delete concerts"
  on public.concerts for delete
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

-- concert_attendance
drop policy if exists "Members read attendance in choir" on public.concert_attendance;
create policy "Members read attendance in choir"
  on public.concert_attendance for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.concerts c
      where c.id = concert_id and c.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Members upsert own attendance" on public.concert_attendance;
create policy "Members upsert own attendance"
  on public.concert_attendance for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Members update own attendance" on public.concert_attendance;
create policy "Members update own attendance"
  on public.concert_attendance for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- rehearsals
drop policy if exists "Members read rehearsals" on public.rehearsals;
create policy "Members read rehearsals"
  on public.rehearsals for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins manage rehearsals" on public.rehearsals;
create policy "Admins manage rehearsals"
  on public.rehearsals for all
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

-- announcements
drop policy if exists "Members read announcements" on public.announcements;
create policy "Members read announcements"
  on public.announcements for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements"
  on public.announcements for all
  to authenticated
  using (choir_id = public.current_user_choir_id() and public.current_user_is_admin())
  with check (choir_id = public.current_user_choir_id() and public.current_user_is_admin());

-- choir_members
drop policy if exists "Members read choir_members" on public.choir_members;
create policy "Members read choir_members"
  on public.choir_members for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Users manage own choir_members row" on public.choir_members;
create policy "Users manage own choir_members row"
  on public.choir_members for all
  to authenticated
  using (user_id = auth.uid() or public.current_user_is_admin())
  with check (user_id = auth.uid() or public.current_user_is_admin());

-- Realtime for configuration
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'configuration'
  ) then
    alter publication supabase_realtime add table public.configuration;
  end if;
end $$;

-- Storage buckets
insert into storage.buckets (id, name, public)
values
  ('logos', 'logos', true),
  ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

-- Storage policies
drop policy if exists "Public read logos" on storage.objects;
create policy "Public read logos"
  on storage.objects for select
  to public
  using (bucket_id = 'logos');

drop policy if exists "Authenticated upload logos" on storage.objects;
create policy "Authenticated upload logos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'logos');

drop policy if exists "Authenticated update logos" on storage.objects;
create policy "Authenticated update logos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'logos')
  with check (bucket_id = 'logos');

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Authenticated upload avatars" on storage.objects;
create policy "Authenticated upload avatars"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars');

drop policy if exists "Authenticated update avatars" on storage.objects;
create policy "Authenticated update avatars"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars')
  with check (bucket_id = 'avatars');
