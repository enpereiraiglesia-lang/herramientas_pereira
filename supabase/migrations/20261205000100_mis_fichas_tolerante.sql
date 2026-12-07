-- Fichas de miembro del usuario actual: el correo se compara sin espacios ni mayúsculas,
-- para que "Juan@Correo.com " en la ficha coincida con "juan@correo.com" del usuario.
create or replace function public.mis_fichas_miembro()
returns table (id uuid)
language sql stable security definer set search_path = ''
as $$
  select m.id
  from public.miembros m
  join public.usuarios u on lower(trim(u.email)) = lower(trim(m.correo))
  where u.id = auth.uid()
    and nullif(trim(m.correo), '') is not null;
$$;

revoke execute on function public.mis_fichas_miembro() from public, anon;
grant execute on function public.mis_fichas_miembro() to authenticated;

notify pgrst, 'reload schema';
