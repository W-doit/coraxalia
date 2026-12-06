-- La Nieve and When You Believe live in the No Sacro folder.
update public.repertoire_pieces
set category = 'No Sacro'
where lower(title) in ('la nieve', 'when you believe')
  and category is distinct from 'No Sacro';
