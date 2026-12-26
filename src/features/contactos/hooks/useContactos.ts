import { useAsync } from '../../../lib/useAsync'
import { contactosService } from '../services/contactosService'
import type { FiltrosContactos } from '../types'

export function useContactos(filtros: FiltrosContactos, soloMios: boolean) {
  const { data, loading, error, reload } = useAsync(
    () => contactosService.listar(filtros, soloMios),
    [filtros.busqueda, filtros.estado, filtros.asignadoA, soloMios]
  )
  return { contactos: data ?? [], loading, error, reload }
}
