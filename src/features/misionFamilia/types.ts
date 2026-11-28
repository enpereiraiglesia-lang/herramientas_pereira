import type { Enums, Tables, TablesInsert } from '../../types/database'

export type GrupoMision = Tables<'mision_familia_grupos'>
export type GrupoMisionInput = Pick<TablesInsert<'mision_familia_grupos'>, 'nombre' | 'descripcion' | 'zona' | 'responsable_id'>

export interface PersonaMini {
  id: string
  nombre: string
}

export interface GrupoMisionConRelaciones extends GrupoMision {
  responsable: PersonaMini | null
  totalContactos: number
  totalMiembros: number
}

export interface ContactoDeMision {
  id: string
  nombre: string
  telefono: string | null
  direccion: string | null
  estado: Enums<'estado_contacto'>
  asignado_a: string | null
  /** Miembro asignado para llamarlo */
  llamador: PersonaMini | null
}

export interface MiembroDeMision extends PersonaMini {
  /** Contactos del grupo que tiene asignados para llamar */
  contactosAsignados: number
}
