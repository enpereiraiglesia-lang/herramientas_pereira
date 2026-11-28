import { supabase } from '../../../lib/supabase'
import type { OpcionMembresia } from '../../grupos/types'
import type { ContactoDeMision, GrupoMisionConRelaciones, GrupoMisionInput, MiembroDeMision, PersonaMini } from '../types'

type Conteo = { count: number }[]

export const misionFamiliaService = {
  /** Miembros de la iglesia (id y nombre): el directorio completo tiene acceso restringido */
  async miembros(): Promise<PersonaMini[]> {
    const { data, error } = await supabase.rpc('miembros_para_mision_familia')
    if (error) throw error
    return data ?? []
  },

  async listar(): Promise<GrupoMisionConRelaciones[]> {
    const [grupos, miembros] = await Promise.all([
      supabase
        .from('mision_familia_grupos')
        .select('*, contactos:mision_familia_contactos(count), integrantes:mision_familia_miembros(count)')
        .order('nombre'),
      this.miembros(),
    ])
    if (grupos.error) throw grupos.error
    const porId = new Map(miembros.map((m) => [m.id, m]))
    return grupos.data.map(({ contactos, integrantes, ...g }) => ({
      ...g,
      responsable: g.responsable_id ? (porId.get(g.responsable_id) ?? null) : null,
      totalContactos: (contactos as unknown as Conteo)[0]?.count ?? 0,
      totalMiembros: (integrantes as unknown as Conteo)[0]?.count ?? 0,
    }))
  },

  async crear(input: GrupoMisionInput) {
    const { error } = await supabase.from('mision_familia_grupos').insert(input)
    if (error) throw error
  },

  async actualizar(id: string, input: GrupoMisionInput) {
    const { data, error } = await supabase.from('mision_familia_grupos').update(input).eq('id', id).select('id')
    if (error) throw error
    if (!data.length) throw new Error('No tienes permiso para editar este grupo')
  },

  async eliminar(id: string) {
    const { data, error } = await supabase.from('mision_familia_grupos').delete().eq('id', id).select('id')
    if (error) throw error
    if (!data.length) throw new Error('No tienes permiso para eliminar este grupo')
  },

  /** Contactos y miembros del grupo, con quién llama a cada contacto */
  async detalle(grupoId: string): Promise<{ contactos: ContactoDeMision[]; miembros: MiembroDeMision[] }> {
    const [contactos, integrantes, todos] = await Promise.all([
      supabase
        .from('mision_familia_contactos')
        .select('contacto:contactos(id, nombre, telefono, direccion, estado, asignado_a)')
        .eq('grupo_id', grupoId),
      supabase.from('mision_familia_miembros').select('miembro_id').eq('grupo_id', grupoId),
      this.miembros(),
    ])
    if (contactos.error) throw contactos.error
    if (integrantes.error) throw integrantes.error
    const porId = new Map(todos.map((m) => [m.id, m]))

    const listaContactos = (contactos.data as unknown as { contacto: Omit<ContactoDeMision, 'llamador'> | null }[])
      .map((f) => f.contacto)
      .filter((c) => c !== null)
      .map((c) => ({ ...c, llamador: c.asignado_a ? (porId.get(c.asignado_a) ?? null) : null }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

    const asignados = new Map<string, number>()
    listaContactos.forEach((c) => c.asignado_a && asignados.set(c.asignado_a, (asignados.get(c.asignado_a) ?? 0) + 1))
    const listaMiembros = integrantes.data
      .map((i) => porId.get(i.miembro_id))
      .filter((m) => m !== undefined)
      .map((m) => ({ ...m, contactosAsignados: asignados.get(m.id) ?? 0 }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

    return { contactos: listaContactos, miembros: listaMiembros }
  },

  // ---------- Contactos ----------
  /** Todos los contactos, indicando en qué grupo de Misión Familia están (si están en alguno) */
  async opcionesContactos(): Promise<OpcionMembresia[]> {
    const [contactos, vinculos] = await Promise.all([
      supabase.from('contactos').select('id, nombre, telefono').order('nombre').limit(2000),
      supabase.from('mision_familia_contactos').select('contacto_id, grupo:mision_familia_grupos(id, nombre)'),
    ])
    if (contactos.error) throw contactos.error
    if (vinculos.error) throw vinculos.error
    const grupoDe = new Map(
      (vinculos.data as unknown as { contacto_id: string; grupo: PersonaMini | null }[]).map((v) => [v.contacto_id, v.grupo])
    )
    return contactos.data.map((c) => {
      const grupo = grupoDe.get(c.id) ?? null
      return { id: c.id, nombre: c.nombre, detalle: c.telefono, grupoId: grupo?.id ?? null, grupoNombre: grupo?.nombre ?? null }
    })
  },

  /** Agrega contactos al grupo; si ya estaban en otro, se mueven. Quien los llama entra al grupo (trigger). */
  async agregarContactos(grupoId: string, ids: string[]) {
    const { error } = await supabase
      .from('mision_familia_contactos')
      .upsert(ids.map((contacto_id) => ({ contacto_id, grupo_id: grupoId })), { onConflict: 'contacto_id' })
    if (error) throw error
  },

  async quitarContacto(contactoId: string) {
    const { error } = await supabase.from('mision_familia_contactos').delete().eq('contacto_id', contactoId)
    if (error) throw error
  },

  /** Cambia el miembro que llama al contacto (si es nuevo en el grupo, entra automáticamente) */
  async asignarLlamada(contactoId: string, miembroId: string | null) {
    const { error } = await supabase.rpc('asignar_llamada_mision_familia', { p_contacto: contactoId, p_miembro: miembroId })
    if (error) throw error
  },

  // ---------- Miembros ----------
  /** Miembros de la iglesia; los que ya están en este grupo quedan marcados para ocultarlos */
  async opcionesMiembros(grupoId: string): Promise<OpcionMembresia[]> {
    const [todos, enGrupo] = await Promise.all([
      this.miembros(),
      supabase.from('mision_familia_miembros').select('miembro_id').eq('grupo_id', grupoId),
    ])
    if (enGrupo.error) throw enGrupo.error
    const ya = new Set(enGrupo.data.map((i) => i.miembro_id))
    // Un miembro puede estar en varios grupos: solo se marca el grupo actual
    return todos.map((m) => ({ id: m.id, nombre: m.nombre, detalle: null, grupoId: ya.has(m.id) ? grupoId : null, grupoNombre: null }))
  },

  async agregarMiembros(grupoId: string, ids: string[]) {
    const { error } = await supabase
      .from('mision_familia_miembros')
      .upsert(ids.map((miembro_id) => ({ grupo_id: grupoId, miembro_id })), { onConflict: 'grupo_id,miembro_id', ignoreDuplicates: true })
    if (error) throw error
  },

  async quitarMiembro(grupoId: string, miembroId: string) {
    const { error } = await supabase.from('mision_familia_miembros').delete().eq('grupo_id', grupoId).eq('miembro_id', miembroId)
    if (error) throw error
  },
}
