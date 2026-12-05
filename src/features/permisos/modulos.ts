import {
  Footprints,
  HandCoins,
  HeartHandshake,
  House,
  IdCard,
  LayoutDashboard,
  PhoneCall,
  SquareKanban,
  UserCheck,
  UserPlus,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'

interface DefinicionModulo {
  label: string
  descripcion: string
  ruta: string | null
  icono: LucideIcon
  /** Sección del menú lateral donde aparece (null = no aparece en el menú) */
  seccion: 'principal' | 'herramientas' | null
  /** Menú general al que pertenece: en Permisos no se muestra aparte, se otorga junto con su padre.
   *  En el menú lateral aparece como submenú del padre (si el usuario tiene ambos). */
  padre?: string
  /** Nombre de la propia ruta cuando el módulo tiene submenú (ej. "Salidas") */
  etiquetaSubmenu?: string
}

/** Catálogo de módulos que el administrador puede habilitar a cada colaborador.
 *  Debe coincidir con la restricción "usuarios_modulos_validos" en Supabase. */
export const MODULOS = {
  inicio: {
    label: 'Inicio',
    descripcion: 'Panel con resumen y llamadas pendientes',
    ruta: '/',
    icono: LayoutDashboard,
    seccion: 'principal',
  },
  contactos: {
    label: 'Contactos',
    descripcion: 'Ver la lista y el detalle de contactos',
    ruta: '/contactos',
    icono: Users,
    seccion: 'principal',
    padre: 'tci',
  },
  seguimiento: {
    label: 'Seguimiento',
    descripcion: 'Tablero por fases y comentarios',
    ruta: '/seguimiento',
    icono: SquareKanban,
    seccion: 'principal',
    padre: 'tci',
  },
  registrar_contacto: {
    label: 'Registrar contactos',
    descripcion: 'Agregar personas nuevas',
    ruta: '/contactos/nuevo',
    icono: UserPlus,
    seccion: null, // se accede desde los botones "Nuevo contacto"
    padre: 'tci',
  },
  llamadas: {
    label: 'Llamadas',
    descripcion: 'Registrar llamadas y ver el historial',
    ruta: null,
    icono: PhoneCall,
    seccion: null,
    padre: 'tci',
  },
  asignar: {
    label: 'Asignar responsables',
    descripcion: 'Elegir quién llama a cada contacto',
    ruta: null,
    icono: UserCheck,
    seccion: null,
    padre: 'tci',
  },
  miembros: {
    label: 'Miembros',
    descripcion: 'Directorio de miembros de la iglesia',
    ruta: '/miembros',
    icono: IdCard,
    seccion: 'principal',
  },
  inversionistas: {
    label: 'Inversionistas del Reino',
    descripcion: 'Cuotas mensuales de los inversionistas',
    ruta: '/inversionistas',
    icono: HandCoins,
    seccion: 'principal',
  },
  tci: {
    label: 'Salidas TCI',
    descripcion: 'Grupos temporales, metas, fotos y reportes',
    ruta: '/tci',
    icono: Footprints,
    seccion: 'principal',
    etiquetaSubmenu: 'Salidas',
  },
  mision_familia: {
    label: 'Red de Cuidado',
    descripcion: 'Grupos de contactos con un miembro responsable',
    ruta: '/red-de-cuidado',
    icono: HeartHandshake,
    seccion: null, // oculto del menú
    padre: 'tci',
  },
  grupos_familiares: {
    label: 'Grupos familiares',
    descripcion: 'Crear y administrar grupos familiares',
    ruta: '/grupos-familiares',
    icono: House,
    seccion: 'herramientas',
  },
  camaras: {
    label: 'Cámaras de energización',
    descripcion: 'Crear y administrar cámaras de oración',
    ruta: '/camaras',
    icono: Zap,
    seccion: 'herramientas',
  },
} satisfies Record<string, DefinicionModulo>

export type Modulo = keyof typeof MODULOS

export const LISTA_MODULOS = Object.keys(MODULOS) as Modulo[]

/** Módulo padre en el menú (si lo tiene) */
export function padreDe(modulo: Modulo): Modulo | null {
  const def: DefinicionModulo = MODULOS[modulo]
  return (def.padre as Modulo | undefined) ?? null
}

/** Menús generales: los únicos que se eligen en Permisos (cada uno da acceso a su menú completo) */
export const MENUS_GENERALES = LISTA_MODULOS.filter((m) => padreDe(m) === null)

/** Submódulos incluidos en un menú general */
export function incluidosEn(modulo: Modulo): Modulo[] {
  return LISTA_MODULOS.filter((m) => padreDe(m) === modulo)
}

/** Primera ruta a la que el usuario tiene acceso (para redirigir tras el login) */
export function primeraRutaPermitida(puede: (m: Modulo) => boolean): string | null {
  const modulo = LISTA_MODULOS.find((m) => MODULOS[m].ruta && puede(m))
  return modulo ? MODULOS[modulo].ruta : null
}
