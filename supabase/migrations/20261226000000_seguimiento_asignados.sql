-- =========================================================
-- Seguimiento de contactos asignados
--   1) usuarios.miembro_id: ficha de miembro del usuario, elegida por el administrador
--      (ya no depende solo de que el correo coincida)
--   2) Al contestar la primera llamada, el contacto pasa a la fase "Primera llamada",
--      sin importar qué usuario lo llamó
--   3) El autor (o un administrador) puede editar sus comentarios
-- =========================================================

-- ---------- 1) Ficha de miembro del usuario ----------
alter table public.usuarios
  add column if not exists miembro_id uuid references public.miembros (id) on delete set null;

-- El colaborador no puede vincularse él mismo a otra ficha
drop policy if exists "usuarios: editar el propio" on public.usuarios;
create policy "usuarios: editar el propio" on public.usuarios
  for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and rol = (select u.rol from public.usuarios u where u.id = auth.uid())
    and email is not distinct from (select u.email from public.usuarios u where u.id = auth.uid())
    and modulos = (select u.modulos from public.usuarios u where u.id = auth.uid())
    and miembro_id is not distinct from (select u.miembro_id from public.usuarios u where u.id = auth.uid())
  );

-- Fichas del usuario actual: la vinculada por el administrador y las que tienen su mismo correo
create or replace function public.mis_fichas_miembro()
returns table (id uuid)
language sql stable security definer set search_path = ''
as $$
  select m.id
  from public.miembros m
  join public.usuarios u
    on m.id = u.miembro_id
    or (nullif(trim(m.correo), '') is not null and lower(trim(u.email)) = lower(trim(m.correo)))
  where u.id = auth.uid();
$$;

revoke execute on function public.mis_fichas_miembro() from public, anon;
grant execute on function public.mis_fichas_miembro() to authenticated;

-- ---------- 2) La llamada actualiza también la fase ----------
-- Solo avanza desde "Contacto inicial": nunca devuelve a un contacto que ya va más adelante.
create or replace function public.actualizar_contacto_por_llamada()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.contactos c
  set ultima_llamada_at = new.fecha_llamada,
      proxima_llamada = new.proxima_llamada,
      estado = case
        when c.estado = 'integrado' then c.estado
        when new.resultado = 'no_interesado' then 'no_interesado'::public.estado_contacto
        when new.resultado in ('no_contesto', 'numero_equivocado') then 'sin_respuesta'::public.estado_contacto
        else 'en_seguimiento'::public.estado_contacto
      end,
      fase = case
        when c.fase = 'contacto_inicial' and new.resultado in ('contesto', 'volver_a_llamar')
          then 'primera_llamada'
        else c.fase
      end
  where c.id = new.contacto_id;
  return new;
end;
$$;

-- Contactos que ya contestaron y siguen en "Contacto inicial" (sin cambios de fase hechos a mano)
update public.contactos c
set fase = 'primera_llamada'
where c.fase = 'contacto_inicial'
  and exists (
    select 1 from public.llamadas l
    where l.contacto_id = c.id and l.resultado in ('contesto', 'volver_a_llamar')
  )
  and not exists (
    select 1 from public.seguimiento_comentarios s
    where s.contacto_id = c.id and s.tipo = 'cambio_fase'
  );

-- ---------- 3) Editar comentarios ----------
drop policy if exists "comentarios: editar" on public.seguimiento_comentarios;
create policy "comentarios: editar" on public.seguimiento_comentarios for update to authenticated
  using (tipo = 'comentario' and (autor_id = auth.uid() or public.es_admin()))
  with check (tipo = 'comentario' and (autor_id = auth.uid() or public.es_admin()));

-- Solo se puede cambiar el texto (no el autor, el contacto ni la fecha)
revoke update on public.seguimiento_comentarios from authenticated;
grant update (texto) on public.seguimiento_comentarios to authenticated;

notify pgrst, 'reload schema';
