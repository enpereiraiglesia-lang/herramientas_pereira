import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../auth/hooks/useAuth'
import { ContactoForm } from '../../contactos/components/ContactoForm'
import { ContactoInfo } from '../../contactos/components/ContactoInfo'
import { useContacto } from '../../contactos/hooks/useContacto'
import { useContactoMutations } from '../../contactos/hooks/useContactoMutations'
import type { ContactoInput } from '../../contactos/types'
import { LlamadaForm } from '../../llamadas/components/LlamadaForm'
import { LlamadasHistorial } from '../../llamadas/components/LlamadasHistorial'
import { useLlamadas } from '../../llamadas/hooks/useLlamadas'
import type { LlamadaInput } from '../../llamadas/types'
import { usePermisos } from '../../permisos/hooks/usePermisos'
import { SeccionPanel } from './SeccionPanel'

interface Props {
  contactoId: string
  /** Se llama al editar el contacto o registrar una llamada (para actualizar el tablero) */
  onActualizado: () => void
}

/** Información completa del contacto (editable) y sus llamadas, hechas por cualquier usuario */
export function FichaSeguimiento({ contactoId, onActualizado }: Props) {
  const { user } = useAuth()
  const { puede } = usePermisos()
  const { contacto, loading, error, reload } = useContacto(contactoId)
  const { actualizar, saving, error: errorGuardar } = useContactoMutations()
  const llamadas = useLlamadas(contactoId)
  const [editando, setEditando] = useState(false)
  const [registrando, setRegistrando] = useState(false)

  async function guardar(input: ContactoInput) {
    if (!(await actualizar(contactoId, input))) return
    await reload()
    setEditando(false)
    onActualizado()
  }

  async function registrarLlamada(input: LlamadaInput) {
    const ok = await llamadas.registrar({ ...input, llamado_por: user?.id })
    if (ok) {
      setRegistrando(false)
      await reload() // el trigger actualiza estado, fase y fechas del contacto
      onActualizado()
    }
    return ok
  }

  return (
    <>
      <SeccionPanel
        titulo="Información del contacto"
        accion={
          contacto &&
          !editando && (
            <Button variant="secondary" onClick={() => setEditando(true)}>
              <Pencil />
              Editar
            </Button>
          )
        }
      >
        {error && <Alert>{error}</Alert>}
        {!contacto ? (
          loading && <Spinner />
        ) : editando ? (
          <ContactoForm
            inicial={contacto}
            saving={saving}
            error={errorGuardar}
            onSubmit={guardar}
            onCancel={() => setEditando(false)}
          />
        ) : (
          <ContactoInfo contacto={contacto} />
        )}
      </SeccionPanel>

      {!editando && (
        <SeccionPanel
          titulo={`Llamadas y notas (${llamadas.llamadas.length})`}
          accion={
            puede('llamadas') && (
              <Button variant="secondary" onClick={() => setRegistrando((r) => !r)}>
                {registrando ? 'Cancelar' : 'Registrar llamada'}
              </Button>
            )
          }
        >
          {registrando && (
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <LlamadaForm
                contactoId={contactoId}
                saving={llamadas.saving}
                error={llamadas.saveError}
                onSubmit={registrarLlamada}
              />
            </div>
          )}
          <LlamadasHistorial
            llamadas={llamadas.llamadas}
            loading={llamadas.loading}
            error={llamadas.error}
            usuarioId={user?.id}
            onEliminar={llamadas.eliminar}
          />
        </SeccionPanel>
      )}
    </>
  )
}
