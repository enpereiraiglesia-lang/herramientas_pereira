-- =========================================================
-- Cada colaborador solo ve los contactos que tiene asignados.
-- Antes la base de datos entregaba todos los contactos a cualquier usuario y el
-- filtro se hacía solo en la pantalla. Ahora lo garantiza la base de datos:
--   - Administrador: todos los contactos
--   - Colaborador: los asignados a su ficha de miembro
--   - Con el módulo de grupos familiares o cámaras: además, los que ya están en esos grupos
-- Las llamadas y los comentarios siguen la misma regla que su contacto.
-- =========================================================

drop policy if exists "contactos: ver" on public.contactos;
create policy "contactos: ver" on public.contactos
  for select to authenticated
  using (
    (select public.es_admin())
    or asignado_a in (select f.id from public.mis_fichas_miembro() f)
    or (grupo_familiar_id is not null and (select public.tiene_modulo('grupos_familiares')))
    or (camara_id is not null and (select public.tiene_modulo('camaras')))
  );

-- La subconsulta aplica la política de contactos: solo se ven las de contactos visibles
drop policy if exists "llamadas: ver" on public.llamadas;
create policy "llamadas: ver" on public.llamadas
  for select to authenticated
  using (exists (select 1 from public.contactos c where c.id = contacto_id));

drop policy if exists "comentarios: ver" on public.seguimiento_comentarios;
create policy "comentarios: ver" on public.seguimiento_comentarios
  for select to authenticated
  using (exists (select 1 from public.contactos c where c.id = contacto_id));

-- Cambiar el responsable: va por función porque, al pasar el contacto a otra persona,
-- quien lo reasigna deja de verlo y un UPDATE directo sería rechazado.
create or replace function public.asignar_contacto(p_contacto uuid, p_miembro uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  actual uuid;
begin
  select c.asignado_a into actual from public.contactos c where c.id = p_contacto;
  if not found then
    raise exception 'Contacto no encontrado';
  end if;
  if actual is not distinct from p_miembro then
    return;
  end if;
  if not public.es_admin() and not (
    public.tiene_modulo('asignar')
    and actual is not null
    and actual in (select f.id from public.mis_fichas_miembro() f)
  ) then
    raise exception 'No tienes permiso para asignar este contacto';
  end if;
  update public.contactos set asignado_a = p_miembro where id = p_contacto;
end;
$$;

revoke execute on function public.asignar_contacto(uuid, uuid) from public, anon;
grant execute on function public.asignar_contacto(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
