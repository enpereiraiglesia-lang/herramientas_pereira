import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { TextArea } from '../../../components/ui/TextArea'
import { usePermisos } from '../../permisos/hooks/usePermisos'
import { useResponsables } from '../hooks/useMisionFamilia'
import type { GrupoMision, GrupoMisionInput } from '../types'

interface Props {
  inicial: GrupoMision | null
  guardando: boolean
  error: string | null
  onSubmit: (input: GrupoMisionInput) => Promise<boolean>
  onCancel: () => void
}

export function GrupoMisionForm({ inicial, guardando, error, onSubmit, onCancel }: Props) {
  const [responsableId, setResponsableId] = useState(inicial?.responsable_id ?? '')
  const responsables = useResponsables()
  const { puede } = usePermisos()
  const sinMiembros = !responsables.loading && responsables.opciones.length === 0

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const texto = (k: string) => String(f.get(k) ?? '').trim() || null
    await onSubmit({
      nombre: String(f.get('nombre')).trim(),
      zona: texto('zona'),
      descripcion: texto('descripcion'),
      responsable_id: responsableId || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label="Nombre del grupo *" name="nombre" required defaultValue={inicial?.nombre} />
        <Input label="Zona / sector" name="zona" defaultValue={inicial?.zona ?? ''} />
        <div className="flex flex-col gap-1 md:col-span-2">
          <Select
            label="Responsable (miembro de la iglesia)"
            name="responsable_id"
            placeholder={sinMiembros ? 'No hay miembros registrados' : 'Sin responsable'}
            options={responsables.opciones}
            value={responsableId}
            disabled={responsables.loading}
            onChange={(e) => setResponsableId(e.target.value)}
          />
          {responsables.error && <p className="text-xs text-rose-600">No se pudo cargar la lista de miembros.</p>}
          {sinMiembros && puede('miembros') && (
            <p className="text-xs text-slate-500">
              Primero registra al responsable en{' '}
              <Link to="/miembros" className="font-medium text-primary-600 hover:underline">
                Miembros
              </Link>
              .
            </p>
          )}
        </div>
      </div>
      <TextArea label="Descripción" name="descripcion" rows={3} defaultValue={inicial?.descripcion ?? ''} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={guardando}>
          Guardar
        </Button>
      </div>
    </form>
  )
}
