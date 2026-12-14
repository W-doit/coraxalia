-- Concerts, rehearsals, and the song library can be managed by the admin or the director.
-- Scores and voice audios live in public buckets; the row stores the public URL or an external link.

create or replace function public.current_user_can_programme()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and role in ('admin', 'director')
  );
$$;

alter table public.concerts
  add column if not exists schedule_locked boolean not null default false;

alter table public.rehearsals
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists repertoire text,
  add column if not exists schedule_locked boolean not null default false;

alter table public.repertoire_pieces
  add column if not exists audios jsonb not null default '{}'::jsonb;

-- concerts: director as well as admin
drop policy if exists "Admins insert concerts" on public.concerts;
drop policy if exists "Programme managers insert concerts" on public.concerts;
create policy "Programme managers insert concerts"
  on public.concerts for insert
  to authenticated
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

drop policy if exists "Admins update concerts" on public.concerts;
drop policy if exists "Programme managers update concerts" on public.concerts;
create policy "Programme managers update concerts"
  on public.concerts for update
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  )
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

drop policy if exists "Admins delete concerts" on public.concerts;
drop policy if exists "Programme managers delete concerts" on public.concerts;
create policy "Programme managers delete concerts"
  on public.concerts for delete
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

-- rehearsals
drop policy if exists "Admins manage rehearsals" on public.rehearsals;
drop policy if exists "Programme managers manage rehearsals" on public.rehearsals;
create policy "Programme managers manage rehearsals"
  on public.rehearsals for all
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  )
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

-- songs and director notes
drop policy if exists "Admins insert repertoire pieces" on public.repertoire_pieces;
drop policy if exists "Programme managers insert repertoire pieces" on public.repertoire_pieces;
create policy "Programme managers insert repertoire pieces"
  on public.repertoire_pieces for insert
  to authenticated
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

drop policy if exists "Admins update repertoire pieces" on public.repertoire_pieces;
drop policy if exists "Programme managers update repertoire pieces" on public.repertoire_pieces;
create policy "Programme managers update repertoire pieces"
  on public.repertoire_pieces for update
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  )
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

drop policy if exists "Admins delete repertoire pieces" on public.repertoire_pieces;
drop policy if exists "Programme managers delete repertoire pieces" on public.repertoire_pieces;
create policy "Programme managers delete repertoire pieces"
  on public.repertoire_pieces for delete
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_can_programme()
  );

drop policy if exists "Admins insert piece notes" on public.piece_notes;
drop policy if exists "Programme managers insert piece notes" on public.piece_notes;
create policy "Programme managers insert piece notes"
  on public.piece_notes for insert
  to authenticated
  with check (
    public.current_user_can_programme()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Admins update piece notes" on public.piece_notes;
drop policy if exists "Programme managers update piece notes" on public.piece_notes;
create policy "Programme managers update piece notes"
  on public.piece_notes for update
  to authenticated
  using (
    public.current_user_can_programme()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  )
  with check (
    public.current_user_can_programme()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Admins delete piece notes" on public.piece_notes;
drop policy if exists "Programme managers delete piece notes" on public.piece_notes;
create policy "Programme managers delete piece notes"
  on public.piece_notes for delete
  to authenticated
  using (
    public.current_user_can_programme()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('scores', 'scores', true, 52428800),
  ('audios', 'audios', true, 52428800)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "Public read scores" on storage.objects;
create policy "Public read scores"
  on storage.objects for select
  to public
  using (bucket_id = 'scores');

drop policy if exists "Programme upload scores" on storage.objects;
create policy "Programme upload scores"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'scores'
    and public.current_user_can_programme()
  );

drop policy if exists "Programme update scores" on storage.objects;
create policy "Programme update scores"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'scores' and public.current_user_can_programme())
  with check (bucket_id = 'scores' and public.current_user_can_programme());

drop policy if exists "Programme delete scores" on storage.objects;
create policy "Programme delete scores"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'scores' and public.current_user_can_programme());

drop policy if exists "Public read audios" on storage.objects;
create policy "Public read audios"
  on storage.objects for select
  to public
  using (bucket_id = 'audios');

drop policy if exists "Programme upload audios" on storage.objects;
create policy "Programme upload audios"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'audios'
    and public.current_user_can_programme()
  );

drop policy if exists "Programme update audios" on storage.objects;
create policy "Programme update audios"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'audios' and public.current_user_can_programme())
  with check (bucket_id = 'audios' and public.current_user_can_programme());

drop policy if exists "Programme delete audios" on storage.objects;
create policy "Programme delete audios"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'audios' and public.current_user_can_programme());
