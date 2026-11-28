import { useState } from 'react'
import { HeartHandshake, Plus } from 'lucide-react'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { EmptyState } from '../../../components/ui/EmptyState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Spinner } from '../../../components/ui/Spinner'
import { useGruposMision } from '../hooks/useMisionFamilia'
import type { GrupoMisionConRelaciones, GrupoMisionInput } from '../types'
import { GrupoMisionDrawer } from './GrupoMisionDrawer'
import { GrupoMisionCard } from './GrupoMisionCard'
import { GrupoMisionForm } from './GrupoMisionForm'

/** Grupos de Misión Familia: contactos agrupados bajo un miembro responsable */
export function MisionFamiliaModulo() {
  const { grupos, reload, loading, error, guardando, saveError, limpiarError, crear, actualizar, eliminar } =
    useGruposMision()
  // null = cerrado, 'nuevo' = creando, o el grupo que se edita
  const [editando, setEditando] = useState<GrupoMisionConRelaciones | 'nuevo' | null>(null)
  const [contactosId, setContactosId] = useState<string | null>(null)
  const abierto = grupos.find((g) => g.id === contactosId) ?? null

  function abrir(valor: GrupoMisionConRelaciones | 'nuevo') {
    limpiarError()
    setEditando(valor)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function guardar(input: GrupoMisionInput) {
    const ok = editando === 'nuevo' ? await crear(input) : editando ? await actualizar(editando.id, input) : false
    if (ok) setEditando(null)
    return ok
  }

  async function borrar(grupo: GrupoMisionConRelaciones) {
    if (!confirm(`¿Eliminar "${grupo.nombre}"? Sus contactos y miembros no se borran, solo quedan sin este grupo.`)) return
    await eliminar(grupo.id)
  }

  return (
    <>
      <PageHeader
        title="Misión Familia"
        subtitle="Grupos de contactos a cargo de un miembro responsable"
        actions={
          !editando && (
            <Button onClick={() => abrir('nuevo')}>
              <Plus />
              Nuevo grupo
            </Button>
          )
        }
      />

      {editando && (
        <Card className="mb-6" title={editando === 'nuevo' ? 'Nuevo grupo' : `Editar ${editando.nombre}`}>
          <GrupoMisionForm
            key={editando === 'nuevo' ? 'nuevo' : editando.id}
            inicial={editando === 'nuevo' ? null : editando}
            guardando={guardando}
            error={saveError}
            onSubmit={guardar}
            onCancel={() => setEditando(null)}
          />
        </Card>
      )}

      {!editando && saveError && (
        <div className="mb-4">
          <Alert>{saveError}</Alert>
        </div>
      )}

      {loading && grupos.length === 0 ? (
        <Spinner />
      ) : error ? (
        <Alert>{error}</Alert>
      ) : grupos.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title="Aún no hay grupos de Misión Familia"
          description="Crea el primero, asígnale un responsable y agrega sus contactos y miembros."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {grupos.map((g) => (
            <GrupoMisionCard
              key={g.id}
              grupo={g}
              onEditar={() => abrir(g)}
              onEliminar={() => borrar(g)}
              onContactos={() => setContactosId(g.id)}
            />
          ))}
        </div>
      )}

      {abierto && <GrupoMisionDrawer grupo={abierto} onCerrar={() => setContactosId(null)} onCambio={() => void reload()} />}
    </>
  )
}
