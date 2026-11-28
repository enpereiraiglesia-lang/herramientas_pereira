-- =========================================================
-- Contactos: el responsable de llamar ahora es un MIEMBRO de la iglesia
-- (antes era un usuario de la app).
-- "Asignados a mí" y las llamadas pendientes se calculan con la ficha de
-- miembro del usuario actual (el correo del miembro coincide con el del usuario).
-- =========================================================

-- 1) Quitar la relación anterior con usuarios
alter table public.contactos drop constraint if exists contactos_asignado_a_fkey;

-- 2) Conservar las asignaciones si el correo del usuario coincide con un miembro
update public.contactos c
set asignado_a = m.id
from public.usuarios u
join public.miembros m on lower(m.correo) = lower(u.email)
where c.asignado_a = u.id;

update public.contactos c
set asignado_a = null
where asignado_a is not null
  and not exists (select 1 from public.miembros m where m.id = c.asignado_a);

-- 3) Nueva relación con miembros
alter table public.contactos
  add constraint contactos_asignado_a_fkey
  foreign key (asignado_a) references public.miembros (id) on delete set null;

-- ---------- Helpers ----------

-- Lista de miembros para asignar y mostrar el responsable (solo id y nombre)
create or replace function public.miembros_para_asignar()
returns table (id uuid, nombre text)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.nombre
  from public.miembros m
  where public.tiene_modulo('contactos')
     or public.tiene_modulo('asignar')
     or public.tiene_modulo('seguimiento')
     or public.tiene_modulo('inicio')
     or public.tiene_modulo('registrar_contacto')
  order by m.nombre;
$$;

-- Fichas de miembro del usuario actual, como tabla (para el API)
create or replace function public.mis_fichas_miembro()
returns table (id uuid)
language sql stable security definer set search_path = ''
as $$
  select m.id
  from public.miembros m
  join public.usuarios u on lower(u.email) = lower(m.correo)
  where u.id = auth.uid() and m.correo is not null;
$$;

revoke execute on function public.miembros_para_asignar() from public, anon;
revoke execute on function public.mis_fichas_miembro() from public, anon;
grant execute on function public.miembros_para_asignar() to authenticated;
grant execute on function public.mis_fichas_miembro() to authenticated;

notify pgrst, 'reload schema';
