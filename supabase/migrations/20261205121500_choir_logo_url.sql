-- Choir picture uploaded by the admin. Members can read it; it is the app icon.
alter table public.choirs
  add column if not exists logo_url text default '';
