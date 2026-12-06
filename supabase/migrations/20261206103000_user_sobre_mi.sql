alter table public.users
  add column if not exists sobre_mi text default '';

alter table public.users
  add column if not exists instagram text default '';

alter table public.users
  add column if not exists facebook text default '';

notify pgrst, 'reload schema';
