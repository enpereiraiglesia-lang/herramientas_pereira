import { useState } from 'react'
import { mensajeError } from '../../../lib/errores'
import { useAsync } from '../../../lib/useAsync'
import { redCuidadoService } from '../services/redCuidadoService'
import type { GrupoRedInput } from '../types'

/** Ejecuta una escritura, recarga y guarda el error para mostrarlo */
function useEscritura(recargar: () => Promise<void>) {
  const [guardando, setGuardando] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  async function ejecutar(fn: () => Promise<unknown>) {
    setGuardando(true)
    setSaveError(null)
    try {
      await fn()
      await recargar()
      return true
    } catch (err) {
      setSaveError(mensajeError(err, 'No se pudo guardar'))
      return false
    } finally {
      setGuardando(false)
    }
  }

  return { guardando, saveError, limpiarError: () => setSaveError(null), ejecutar }
}

export function useGruposRed() {
  const { data, loading, error, reload } = useAsync(() => redCuidadoService.listar(), [])
  const { ejecutar, ...escritura } = useEscritura(reload)
  return {
    grupos: data ?? [],
    loading,
    error,
    reload,
    ...escritura,
    crear: (input: GrupoRedInput) => ejecutar(() => redCuidadoService.crear(input)),
    actualizar: (id: string, input: GrupoRedInput) => ejecutar(() => redCuidadoService.actualizar(id, input)),
    eliminar: (id: string) => ejecutar(() => redCuidadoService.eliminar(id)),
  }
}

/** Contactos y miembros de un grupo, con las acciones para administrarlos */
export function useDetalleRed(grupoId: string, onCambio: () => void) {
  const { data, loading, error, reload } = useAsync(() => redCuidadoService.detalle(grupoId), [grupoId])
  const { ejecutar, ...escritura } = useEscritura(async () => {
    await reload()
    onCambio()
  })
  const s = redCuidadoService
  return {
    contactos: data?.contactos ?? [],
    miembros: data?.miembros ?? [],
    loading,
    error,
    ...escritura,
    agregarContactos: (ids: string[]) => ejecutar(() => s.agregarContactos(grupoId, ids)),
    quitarContacto: (id: string) => ejecutar(() => s.quitarContacto(id)),
    asignarLlamada: (contactoId: string, miembroId: string | null) => ejecutar(() => s.asignarLlamada(contactoId, miembroId)),
    agregarMiembros: (ids: string[]) => ejecutar(() => s.agregarMiembros(grupoId, ids)),
    quitarMiembro: (id: string) => ejecutar(() => s.quitarMiembro(grupoId, id)),
  }
}

export function useResponsables() {
  const { data, loading, error } = useAsync(() => redCuidadoService.miembros(), [])
  return { opciones: (data ?? []).map((m) => ({ value: m.id, label: m.nombre })), loading, error }
}
