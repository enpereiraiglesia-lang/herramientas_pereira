import { supabase } from '../../../lib/supabase'
import { hoyISO } from '../../../lib/format'
import type { ContactoConRelaciones, ContactoInput, FiltrosContactos } from '../types'
import { responsablesService } from './responsablesService'

type SinAsignado = Omit<ContactoConRelaciones, 'asignado'>

const SELECT_CON_RELACIONES = `
  *,
  registrador:usuarios!contactos_registrado_por_fkey(id, nombre)
`

export const contactosService = {
  /** Con `soloMios` trae únicamente los asignados al usuario actual (no los nuevos sin asignar) */
  async listar(filtros: FiltrosContactos, soloMios: boolean): Promise<ContactoConRelaciones[]> {
    let query = supabase.from('contactos').select(SELECT_CON_RELACIONES).order('created_at', { ascending: false })

    if (soloMios) {
      const fichas = await responsablesService.misFichas()
      if (!fichas.length) return []
      query = query.in('asignado_a', fichas)
    }

    const q = filtros.busqueda.trim()
    if (q) query = query.or(`nombre.ilike.%${q}%,telefono.ilike.%${q}%,direccion.ilike.%${q}%`)
    if (filtros.estado) query = query.eq('estado', filtros.estado)
    if (filtros.asignadoA === 'sin') query = query.is('asignado_a', null)
    else if (filtros.asignadoA) query = query.eq('asignado_a', filtros.asignadoA)

    const { data, error } = await query
    if (error) throw error
    return responsablesService.conAsignado(data as unknown as SinAsignado[])
  },

  async obtener(id: string): Promise<ContactoConRelaciones> {
    const { data, error } = await supabase.from('contactos').select(SELECT_CON_RELACIONES).eq('id', id).maybeSingle()
    if (error) throw error
    if (!data) throw new Error('Este contacto no existe o no está asignado a ti')
    const [conAsignado] = await responsablesService.conAsignado([data as unknown as SinAsignado])
    return conAsignado
  },

  /** Contactos asignados al usuario (a su ficha de miembro) que necesitan llamada
   *  (nuevos o con próxima llamada vencida). */
  async pendientes(): Promise<ContactoConRelaciones[]> {
    const fichas = await responsablesService.misFichas()
    if (!fichas.length) return []
    const { data, error } = await supabase
      .from('contactos')
      .select(SELECT_CON_RELACIONES)
      .in('asignado_a', fichas)
      .not('estado', 'in', '(integrado,no_interesado)')
      .or(`ultima_llamada_at.is.null,proxima_llamada.lte.${hoyISO()}`)
      .order('proxima_llamada', { ascending: true, nullsFirst: true })
    if (error) throw error
    return responsablesService.conAsignado(data as unknown as SinAsignado[])
  },

  /** Conteos para el panel principal. Con `soloMios` solo cuenta los asignados al usuario. */
  async resumen(soloMios: boolean) {
    const fichas = await responsablesService.misFichas()
    if (soloMios && !fichas.length) return { total: 0, nuevos: 0, misAsignados: 0, integrados: 0 }
    const base = () => {
      const query = supabase.from('contactos').select('id', { count: 'exact', head: true })
      return soloMios ? query.in('asignado_a', fichas) : query
    }
    const resultados = await Promise.all([
      base(),
      base().eq('estado', 'nuevo'),
      // Sin ficha de miembro no tiene contactos asignados
      fichas.length ? base().in('asignado_a', fichas) : Promise.resolve({ count: 0, error: null }),
      base().eq('estado', 'integrado'),
    ])
    const [total, nuevos, misAsignados, integrados] = resultados.map((r) => {
      if (r.error) throw r.error
      return r.count ?? 0
    })
    return { total, nuevos, misAsignados, integrados }
  },

  async crear(input: ContactoInput) {
    // El id se genera aquí: un colaborador no puede leer de vuelta un contacto que no tiene asignado
    const id = crypto.randomUUID()
    const { error } = await supabase.from('contactos').insert({ ...input, id })
    if (error) throw error
    return { id }
  },

  async actualizar(id: string, { asignado_a, ...datos }: Partial<ContactoInput>) {
    if (Object.keys(datos).length) {
      const { data, error } = await supabase.from('contactos').update(datos).eq('id', id).select('id')
      if (error) throw error
      if (!data.length) throw new Error('No tienes permiso para editar este contacto')
    }
    // Al final: al pasarlo a otra persona, el colaborador deja de tener acceso al contacto
    if (asignado_a !== undefined) {
      const { error } = await supabase.rpc('asignar_contacto', { p_contacto: id, p_miembro: asignado_a })
      if (error) throw error
    }
  },

  async eliminar(id: string) {
    const { error } = await supabase.from('contactos').delete().eq('id', id)
    if (error) throw error
  },
}
