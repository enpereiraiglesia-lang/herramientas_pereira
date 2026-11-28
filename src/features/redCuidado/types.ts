import type { Enums, Tables, TablesInsert } from '../../types/database'

export type GrupoRed = Tables<'mision_familia_grupos'>
export type GrupoRedInput = Pick<TablesInsert<'mision_familia_grupos'>, 'nombre' | 'descripcion' | 'zona' | 'responsable_id'>

export interface PersonaMini {
  id: string
  nombre: string
}

export interface GrupoRedConRelaciones extends GrupoRed {
  responsable: PersonaMini | null
  totalContactos: number
  totalMiembros: number
}

export interface ContactoDeRed {
  id: string
  nombre: string
  telefono: string | null
  direccion: string | null
  estado: Enums<'estado_contacto'>
  asignado_a: string | null
  /** Miembro asignado para llamarlo */
  llamador: PersonaMini | null
}

export interface MiembroDeRed extends PersonaMini {
  /** Contactos del grupo que tiene asignados para llamar */
  contactosAsignados: number
}
