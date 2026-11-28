import { Select } from '../../../components/ui/Select'
import { useAsync } from '../../../lib/useAsync'
import { responsablesService } from '../services/responsablesService'

interface Props {
  label?: string
  name?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Agrega la opción "Sin asignar" (valor 'sin'), útil en filtros */
  incluirSinAsignar?: boolean
}

/** Selector del responsable de un contacto: miembros de la iglesia */
export function ResponsableSelect({
  label = 'Asignado a',
  name = 'asignado_a',
  value,
  onChange,
  placeholder = 'Sin asignar',
  incluirSinAsignar = false,
}: Props) {
  const { data, loading, error } = useAsync(() => responsablesService.listar(), [])
  const opciones = (data ?? []).map((m) => ({ value: m.id, label: m.nombre }))
  if (incluirSinAsignar) opciones.unshift({ value: 'sin', label: 'Sin asignar' })

  return (
    <div className="flex flex-col gap-1">
      <Select
        label={label}
        name={name}
        value={value}
        disabled={loading}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        options={opciones}
      />
      {error && <p className="text-xs text-rose-600">No se pudo cargar la lista de miembros.</p>}
    </div>
  )
}
