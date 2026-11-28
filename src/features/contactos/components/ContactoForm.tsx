import { useState, type FormEvent } from 'react'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { DatePicker } from '../../../components/ui/DatePicker'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { TextArea } from '../../../components/ui/TextArea'
import { hoyISO } from '../../../lib/format'
import { usePermisos } from '../../permisos/hooks/usePermisos'
import { ResponsableSelect } from './ResponsableSelect'
import { OPCIONES_ESTADO, type Contacto, type ContactoInput, type EstadoContacto } from '../types'

/** Fecha AAAA-MM-DD en la zona horaria local a partir de un timestamp */
function fechaLocal(timestamp: string) {
  const d = new Date(timestamp)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

interface Props {
  inicial?: Contacto | null
  saving: boolean
  error: string | null
  onSubmit: (input: ContactoInput) => void
  onCancel: () => void
}

export function ContactoForm({ inicial, saving, error, onSubmit, onCancel }: Props) {
  const [asignadoA, setAsignadoA] = useState(inicial?.asignado_a ?? '')
  const { puede } = usePermisos() // sin el módulo "asignar" se conserva la asignación actual

  /** Última y próxima llamada (solo al editar). La última llamada solo se envía si cambió,
   *  así se conserva la hora exacta que registró la llamada. */
  function datosLlamadas(f: FormData): Pick<ContactoInput, 'ultima_llamada_at' | 'proxima_llamada'> {
    const ultima = String(f.get('ultima_llamada') ?? '') || null
    const ultimaInicial = inicial?.ultima_llamada_at ? fechaLocal(inicial.ultima_llamada_at) : null
    return {
      proxima_llamada: String(f.get('proxima_llamada') ?? '') || null,
      ...(ultima !== ultimaInicial && {
        // Mediodía local: evita que la fecha cambie de día por la zona horaria
        ultima_llamada_at: ultima ? new Date(`${ultima}T12:00:00`).toISOString() : null,
      }),
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const texto = (k: string) => String(f.get(k) ?? '').trim() || null
    onSubmit({
      nombre: String(f.get('nombre')).trim(),
      telefono: texto('telefono'),
      direccion: texto('direccion'),
      lugar_contacto: texto('lugar_contacto'),
      observaciones: texto('observaciones'),
      fecha_contacto: String(f.get('fecha_contacto')) || hoyISO(),
      estado: (f.get('estado') as EstadoContacto) || 'nuevo',
      asignado_a: asignadoA || null,
      ...(inicial && datosLlamadas(f)),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label="Nombre completo *" name="nombre" required defaultValue={inicial?.nombre} autoComplete="off" />
        <Input label="Teléfono" name="telefono" type="tel" inputMode="tel" defaultValue={inicial?.telefono ?? ''} />
        <Input label="Dirección" name="direccion" defaultValue={inicial?.direccion ?? ''} />
        <Input
          label="Lugar donde se contactó"
          name="lugar_contacto"
          placeholder="Ej: Parque central"
          defaultValue={inicial?.lugar_contacto ?? ''}
        />
        <DatePicker
          label="Fecha de contacto"
          name="fecha_contacto"
          required
          max={hoyISO()}
          defaultValue={inicial?.fecha_contacto ?? hoyISO()}
        />
        <Select label="Estado" name="estado" options={OPCIONES_ESTADO} defaultValue={inicial?.estado ?? 'nuevo'} />
        {puede('asignar') && (
          <ResponsableSelect label="Asignar a (miembro que lo llamará)" value={asignadoA} onChange={setAsignadoA} />
        )}
        {inicial && (
          <>
            <DatePicker
              label="Última llamada"
              name="ultima_llamada"
              max={hoyISO()}
              placeholder="Sin llamadas"
              defaultValue={inicial.ultima_llamada_at ? fechaLocal(inicial.ultima_llamada_at) : null}
            />
            <DatePicker
              label="Próxima llamada"
              name="proxima_llamada"
              placeholder="Sin programar"
              defaultValue={inicial.proxima_llamada}
            />
          </>
        )}
      </div>
      <TextArea
        label="Observaciones"
        name="observaciones"
        placeholder="Petición de oración, situación familiar, interés mostrado..."
        defaultValue={inicial?.observaciones ?? ''}
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving}>
          Guardar contacto
        </Button>
      </div>
    </form>
  )
}
