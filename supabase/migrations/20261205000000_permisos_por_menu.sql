-- Permisos por menú general: tener el menú da acceso a todos sus submódulos.
-- Debe coincidir con el campo "padre" de src/features/permisos/modulos.ts

create or replace function public.menu_de_modulo(modulo text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when modulo in ('contactos', 'seguimiento', 'registrar_contacto', 'llamadas', 'asignar', 'mision_familia')
      then 'tci'
    else modulo
  end;
$$;

-- ¿El usuario actual tiene el módulo? (directamente o por tener su menú general)
create or replace function public.tiene_modulo(modulo text)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.usuarios
    where id = auth.uid()
      and (
        rol = 'administrador'
        or modulo = any (modulos)
        or public.menu_de_modulo(modulo) = any (modulos)
      )
  );
$$;

grant execute on function public.menu_de_modulo(text) to authenticated;
grant execute on function public.tiene_modulo(text) to authenticated;
