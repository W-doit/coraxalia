-- Let open apps hear new scores and events without waiting for the next refresh.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'repertoire_pieces'
  ) then
    alter publication supabase_realtime add table public.repertoire_pieces;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'concerts'
  ) then
    alter publication supabase_realtime add table public.concerts;
  end if;
end $$;
