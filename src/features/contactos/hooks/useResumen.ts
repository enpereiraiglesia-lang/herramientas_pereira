import { useAsync } from '../../../lib/useAsync'
import { contactosService } from '../services/contactosService'

export function useResumen(perfilId: string | undefined, soloMios: boolean) {
  const { data, loading, error } = useAsync(
    () => (perfilId ? contactosService.resumen(soloMios) : Promise.resolve(null)),
    [perfilId, soloMios]
  )
  return { resumen: data, loading, error }
}
