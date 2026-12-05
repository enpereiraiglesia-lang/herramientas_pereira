import { Input } from '../../../components/ui/Input'
import { ResponsableSelect } from '../../contactos/components/ResponsableSelect'
import type { FiltrosTablero as Filtros } from '../types'

interface Props {
  filtros: Filtros
  total: number
  /** El tablero muestra solo los contactos asignados al usuario: no se filtra por responsable */
  soloMios: boolean
  onChange: (filtros: Filtros) => void
}

export function FiltrosTablero({ filtros, total, soloMios, onChange }: Props) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="sm:w-72">
        <Input
          label="Buscar"
          name="buscar_tablero"
          type="search"
          placeholder="Nombre o teléfono"
          value={filtros.busqueda}
          onChange={(e) => onChange({ ...filtros, busqueda: e.target.value })}
        />
      </div>
      {!soloMios && (
        <div className="sm:w-64">
          <ResponsableSelect
            label="Responsable de llamar"
            name="filtro_tablero_asignado"
            placeholder="Todos"
            incluirSinAsignar
            value={filtros.asignadoA}
            onChange={(asignadoA) => onChange({ ...filtros, asignadoA })}
          />
        </div>
      )}
      <p className="pb-3 text-sm text-slate-500 sm:ml-auto">
        {total} contacto{total === 1 ? '' : 's'} {soloMios ? `asignado${total === 1 ? '' : 's'} a ti` : 'en seguimiento'}
      </p>
    </div>
  )
}
