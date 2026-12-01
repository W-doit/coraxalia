-- Repertoire pieces (Drive PDF links) + shared admin annotations

create table if not exists public.repertoire_pieces (
  id uuid primary key default gen_random_uuid(),
  choir_id uuid not null references public.choirs(id) on delete cascade,
  category text not null check (category in ('Navidad', 'Sacro', 'No Sacro')),
  title text not null,
  composer text default '',
  drive_file_url text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.users(id) on delete set null
);

create table if not exists public.piece_notes (
  id uuid primary key default gen_random_uuid(),
  piece_id uuid not null references public.repertoire_pieces(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.users(id) on delete set null
);

create index if not exists repertoire_pieces_choir_category_idx
  on public.repertoire_pieces (choir_id, category);

create index if not exists piece_notes_piece_id_idx
  on public.piece_notes (piece_id);

alter table public.repertoire_pieces enable row level security;
alter table public.piece_notes enable row level security;

drop policy if exists "Members read repertoire pieces" on public.repertoire_pieces;
create policy "Members read repertoire pieces"
  on public.repertoire_pieces for select
  to authenticated
  using (choir_id = public.current_user_choir_id());

drop policy if exists "Admins insert repertoire pieces" on public.repertoire_pieces;
create policy "Admins insert repertoire pieces"
  on public.repertoire_pieces for insert
  to authenticated
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_is_admin()
  );

drop policy if exists "Admins update repertoire pieces" on public.repertoire_pieces;
create policy "Admins update repertoire pieces"
  on public.repertoire_pieces for update
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_is_admin()
  )
  with check (
    choir_id = public.current_user_choir_id()
    and public.current_user_is_admin()
  );

drop policy if exists "Admins delete repertoire pieces" on public.repertoire_pieces;
create policy "Admins delete repertoire pieces"
  on public.repertoire_pieces for delete
  to authenticated
  using (
    choir_id = public.current_user_choir_id()
    and public.current_user_is_admin()
  );

drop policy if exists "Members read piece notes" on public.piece_notes;
create policy "Members read piece notes"
  on public.piece_notes for select
  to authenticated
  using (
    exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Admins insert piece notes" on public.piece_notes;
create policy "Admins insert piece notes"
  on public.piece_notes for insert
  to authenticated
  with check (
    public.current_user_is_admin()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Admins update piece notes" on public.piece_notes;
create policy "Admins update piece notes"
  on public.piece_notes for update
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  )
  with check (
    public.current_user_is_admin()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );

drop policy if exists "Admins delete piece notes" on public.piece_notes;
create policy "Admins delete piece notes"
  on public.piece_notes for delete
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1 from public.repertoire_pieces p
      where p.id = piece_id
        and p.choir_id = public.current_user_choir_id()
    )
  );
