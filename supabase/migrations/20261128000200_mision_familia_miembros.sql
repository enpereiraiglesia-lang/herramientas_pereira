-- =========================================================
-- Red de Cuidado: miembros del grupo y responsable de llamar a cada contacto
--   mision_familia_miembros  Miembros de la iglesia que forman parte del grupo
-- Al agregar un contacto al grupo (o al cambiarle quién lo llama), el miembro
-- asignado para llamarlo (contactos.asignado_a) entra automáticamente al grupo.
-- =========================================================

create table public.mision_familia_miembros (
  grupo_id uuid not null references public.mision_familia_grupos (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id) on delete cascade,
  created_at timestamptz not null default now(),
  agregado_por uuid references public.usuarios (id) on delete set null default auth.uid(),
  primary key (grupo_id, miembro_id)
);

create index mision_familia_miembros_miembro_idx on public.mision_familia_miembros (miembro_id);

alter table public.mision_familia_miembros enable row level security;

create policy "mision_familia_miembros: ver" on public.mision_familia_miembros for select to authenticated
  using (public.tiene_modulo('mision_familia'));
create policy "mision_familia_miembros: agregar" on public.mision_familia_miembros for insert to authenticated
  with check (public.tiene_modulo('mision_familia'));
create policy "mision_familia_miembros: quitar" on public.mision_familia_miembros for delete to authenticated
  using (public.tiene_modulo('mision_familia'));

grant select, insert, delete on public.mision_familia_miembros to authenticated;
revoke all on public.mision_familia_miembros from anon;

-- Miembros que ya llaman a contactos de los grupos existentes
insert into public.mision_familia_miembros (grupo_id, miembro_id, agregado_por)
select distinct mc.grupo_id, c.asignado_a, null::uuid
from public.mision_familia_contactos mc
join public.contactos c on c.id = mc.contacto_id
where c.asignado_a is not null
on conflict do nothing;

-- ---------- El que llama entra al grupo automáticamente ----------

-- Al agregar o mover un contacto a un grupo
create or replace function public.mision_familia_sumar_llamador()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.mision_familia_miembros (grupo_id, miembro_id)
  select new.grupo_id, c.asignado_a
  from public.contactos c
  where c.id = new.contacto_id and c.asignado_a is not null
  on conflict do nothing;
  return new;
end;
$$;

create trigger mision_familia_sumar_llamador
  after insert or update of grupo_id on public.mision_familia_contactos
  for each row execute function public.mision_familia_sumar_llamador();

-- Al cambiar a quién se le asigna llamar un contacto que está en un grupo
create or replace function public.mision_familia_sumar_llamador_contacto()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.asignado_a is not null and new.asignado_a is distinct from old.asignado_a then
    insert into public.mision_familia_miembros (grupo_id, miembro_id)
    select mc.grupo_id, new.asignado_a
    from public.mision_familia_contactos mc
    where mc.contacto_id = new.id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger mision_familia_sumar_llamador_contacto
  after update of asignado_a on public.contactos
  for each row execute function public.mision_familia_sumar_llamador_contacto();

-- ---------- Asignar quién llama desde el grupo ----------
-- Solo para contactos del grupo y con el módulo "mision_familia"
-- (no requiere el módulo "asignar").
create or replace function public.asignar_llamada_mision_familia(p_contacto uuid, p_miembro uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tiene_modulo('mision_familia') then
    raise exception 'No tienes permiso para administrar la Red de Cuidado' using errcode = '42501';
  end if;
  if not exists (select 1 from public.mision_familia_contactos where contacto_id = p_contacto) then
    raise exception 'El contacto no pertenece a ningún grupo de la Red de Cuidado';
  end if;
  update public.contactos set asignado_a = p_miembro where id = p_contacto;
end;
$$;

revoke execute on function public.asignar_llamada_mision_familia(uuid, uuid) from public, anon;
grant execute on function public.asignar_llamada_mision_familia(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
