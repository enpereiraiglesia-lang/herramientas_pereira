import { supabase } from '../../../lib/supabase'
import { responsablesService } from '../../contactos/services/responsablesService'
import type { Comentario, TarjetaContacto } from '../types'

const SELECT_TARJETA = `
  id, nombre, telefono, estado, fase, fase_actualizada_at, grupo_familiar_id, camara_id, asignado_a,
  grupo_familiar:grupos!contactos_grupo_familiar_id_fkey(id, nombre),
  camara:grupos!contactos_camara_id_fkey(id, nombre),
  comentarios:seguimiento_comentarios(tipo)
`

export const seguimientoService = {
  async fases() {
    const { data, error } = await supabase.from('fases_seguimiento').select('*').order('orden')
    if (error) throw error
    return data
  },

  /** Contactos del tablero. Con `soloMios` trae únicamente los asignados al usuario actual
   *  (a sus fichas de miembro) como responsable de llamar.
   *  `sinFicha` indica que el usuario no tiene una ficha de miembro vinculada. */
  async tablero(soloMios: boolean): Promise<{ contactos: TarjetaContacto[]; sinFicha: boolean }> {
    let query = supabase.from('contactos').select(SELECT_TARJETA)
    if (soloMios) {
      const fichas = await responsablesService.misFichas()
      // Sin ficha de miembro no tiene contactos asignados
      if (!fichas.length) return { contactos: [], sinFicha: true }
      query = query.in('asignado_a', fichas)
    }
    const { data, error } = await query.order('fase_actualizada_at', { ascending: false })
    if (error) throw error
    const contactos = await responsablesService.conAsignado(data as unknown as Omit<TarjetaContacto, 'asignado'>[])
    return { contactos, sinFicha: false }
  },

  async moverFase(contactoId: string, fase: string) {
    const { data, error } = await supabase.from('contactos').update({ fase }).eq('id', contactoId).select('id')
    if (error) throw error
    if (!data.length) throw new Error('No tienes permiso para mover este contacto')
  },

  async vincular(contactoId: string, vinculos: { grupo_familiar_id?: string | null; camara_id?: string | null }) {
    const { data, error } = await supabase.from('contactos').update(vinculos).eq('id', contactoId).select('id')
    if (error) throw error
    if (!data.length) throw new Error('No tienes permiso para editar este contacto')
  },

  async comentarios(contactoId: string): Promise<Comentario[]> {
    const { data, error } = await supabase
      .from('seguimiento_comentarios')
      .select('*, autor:usuarios!seguimiento_comentarios_autor_id_fkey(id, nombre)')
      .eq('contacto_id', contactoId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as Comentario[]
  },

  async comentar(contactoId: string, fase: string, texto: string, autorId: string | undefined) {
    const { error } = await supabase
      .from('seguimiento_comentarios')
      .insert({ contacto_id: contactoId, fase, texto, autor_id: autorId })
    if (error) throw error
  },

  async editarComentario(id: string, texto: string) {
    const { data, error } = await supabase.from('seguimiento_comentarios').update({ texto }).eq('id', id).select('id')
    if (error) throw error
    if (!data.length) throw new Error('Solo el autor o un administrador puede editar este comentario')
  },

  async eliminarComentario(id: string) {
    const { error } = await supabase.from('seguimiento_comentarios').delete().eq('id', id)
    if (error) throw error
  },
}
