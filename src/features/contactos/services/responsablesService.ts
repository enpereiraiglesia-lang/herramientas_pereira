import { supabase } from '../../../lib/supabase'
import type { PerfilMini } from '../types'

/** Responsables de llamar: miembros de la iglesia.
 *  Los nombres se obtienen por RPC porque el directorio de miembros tiene acceso restringido. */
export const responsablesService = {
  async listar(): Promise<PerfilMini[]> {
    const { data, error } = await supabase.rpc('miembros_para_asignar')
    if (error) throw error
    return data ?? []
  },

  /** Ids de las fichas de miembro del usuario actual (coinciden por correo) */
  async misFichas(): Promise<string[]> {
    const { data, error } = await supabase.rpc('mis_fichas_miembro')
    if (error) throw error
    return (data ?? []).map((f) => f.id)
  },

  /** Agrega a cada fila el responsable { id, nombre } según su asignado_a */
  async conAsignado<T extends { asignado_a: string | null }>(filas: T[]): Promise<(T & { asignado: PerfilMini | null })[]> {
    const conId = filas.some((f) => f.asignado_a)
    const porId = new Map(conId ? (await this.listar()).map((m) => [m.id, m]) : [])
    return filas.map((f) => ({ ...f, asignado: f.asignado_a ? (porId.get(f.asignado_a) ?? null) : null }))
  },
}
