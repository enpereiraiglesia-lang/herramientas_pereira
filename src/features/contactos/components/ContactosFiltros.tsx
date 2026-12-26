import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { ResponsableSelect } from './ResponsableSelect'
import { OPCIONES_ESTADO, type EstadoContacto, type FiltrosContactos } from '../types'

interface Props {
  filtros: FiltrosContactos
  /** Solo se listan los contactos del usuario: no se filtra por responsable */
  soloMios: boolean
  onChange: (filtros: FiltrosContactos) => void
}

export function ContactosFiltros({ filtros, soloMios, onChange }: Props) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
      <Input
        label="Buscar"
        name="busqueda"
        type="search"
        placeholder="Nombre, teléfono o dirección"
        value={filtros.busqueda}
        onChange={(e) => onChange({ ...filtros, busqueda: e.target.value })}
      />
      <Select
        label="Estado"
        name="estado"
        placeholder="Todos"
        options={OPCIONES_ESTADO}
        value={filtros.estado}
        onChange={(e) => onChange({ ...filtros, estado: e.target.value as EstadoContacto | '' })}
      />
      {!soloMios && (
        <ResponsableSelect
          label="Asignado a"
          name="filtro_asignado"
          placeholder="Todos"
          incluirSinAsignar
          value={filtros.asignadoA}
          onChange={(asignadoA) => onChange({ ...filtros, asignadoA })}
        />
      )}
    </div>
  )
}
