-- =========================================================
-- Misión Familia: grupos de contactos con un miembro responsable
--   mision_familia_grupos     El grupo, con su responsable (miembro de la iglesia)
--   mision_familia_contactos  Contactos del grupo (un contacto está en un solo grupo)
-- Permisos: módulo "mision_familia" (aparece como submenú de Salidas TCI).
-- =========================================================

create table public.mision_familia_grupos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre text not null check (length(trim(nombre)) > 0),
  descripcion text,
  zona text,
  responsable_id uuid references public.miembros (id) on delete set null,
  creado_por uuid references public.usuarios (id) on delete set null default auth.uid()
);

create index mision_familia_grupos_nombre_idx on public.mision_familia_grupos (lower(nombre));

create table public.mision_familia_contactos (
  contacto_id uuid primary key references public.contactos (id) on delete cascade,
  grupo_id uuid not null references public.mision_familia_grupos (id) on delete cascade,
  created_at timestamptz not null default now(),
  agregado_por uuid references public.usuarios (id) on delete set null default auth.uid()
);

create index mision_familia_contactos_grupo_idx on public.mision_familia_contactos (grupo_id);

-- ---------- Nuevo módulo de permisos ----------
alter table public.usuarios drop constraint usuarios_modulos_validos;
alter table public.usuarios add constraint usuarios_modulos_validos
  check (modulos <@ array[
    'inicio', 'contactos', 'registrar_contacto', 'llamadas', 'asignar',
    'seguimiento', 'grupos_familiares', 'camaras', 'miembros', 'inversionistas', 'tci',
    'mision_familia'
  ]::text[]);

-- ---------- Miembros para elegir responsable (solo id y nombre) ----------
create or replace function public.miembros_para_mision_familia()
returns table (id uuid, nombre text)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.nombre from public.miembros m
  where public.tiene_modulo('mision_familia')
  order by m.nombre;
$$;

revoke execute on function public.miembros_para_mision_familia() from public, anon;
grant execute on function public.miembros_para_mision_familia() to authenticated;

-- ---------- RLS ----------
alter table public.mision_familia_grupos enable row level security;
alter table public.mision_familia_contactos enable row level security;

create policy "mision_familia_grupos: ver" on public.mision_familia_grupos for select to authenticated
  using (public.tiene_modulo('mision_familia'));
create policy "mision_familia_grupos: crear" on public.mision_familia_grupos for insert to authenticated
  with check (public.tiene_modulo('mision_familia') and coalesce(creado_por, auth.uid()) = auth.uid());
create policy "mision_familia_grupos: editar" on public.mision_familia_grupos for update to authenticated
  using (public.tiene_modulo('mision_familia')) with check (public.tiene_modulo('mision_familia'));
create policy "mision_familia_grupos: eliminar" on public.mision_familia_grupos for delete to authenticated
  using (public.tiene_modulo('mision_familia'));

create policy "mision_familia_contactos: ver" on public.mision_familia_contactos for select to authenticated
  using (public.tiene_modulo('mision_familia'));
create policy "mision_familia_contactos: agregar" on public.mision_familia_contactos for insert to authenticated
  with check (public.tiene_modulo('mision_familia'));
create policy "mision_familia_contactos: mover" on public.mision_familia_contactos for update to authenticated
  using (public.tiene_modulo('mision_familia')) with check (public.tiene_modulo('mision_familia'));
create policy "mision_familia_contactos: quitar" on public.mision_familia_contactos for delete to authenticated
  using (public.tiene_modulo('mision_familia'));

grant select, insert, update, delete on public.mision_familia_grupos to authenticated;
grant select, insert, update, delete on public.mision_familia_contactos to authenticated;
revoke all on public.mision_familia_grupos, public.mision_familia_contactos from anon;

notify pgrst, 'reload schema';
