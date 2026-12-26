import { useDeferredValue, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { useContactos } from '../hooks/useContactos'
import type { FiltrosContactos } from '../types'
import { ContactosFiltros } from './ContactosFiltros'
import { ContactosList } from './ContactosList'
import { ExportarContactos } from './ExportarContactos'

const FILTROS_INICIALES: FiltrosContactos = { busqueda: '', estado: '', asignadoA: '' }

/** Listado de contactos con búsqueda y filtros */
export function ContactosExplorer() {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const busqueda = useDeferredValue(filtros.busqueda)
  // El administrador ve todos los contactos; cada colaborador, solo los que tiene asignados
  const { esAdmin } = useAuth()
  const { contactos, loading, error } = useContactos({ ...filtros, busqueda }, !esAdmin)

  return (
    <>
      <ContactosFiltros soloMios={!esAdmin} filtros={filtros} onChange={setFiltros} />
      {!loading && !error && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            {contactos.length} contacto{contactos.length === 1 ? '' : 's'}
          </p>
          <ExportarContactos contactos={contactos} />
        </div>
      )}
      <ContactosList
        contactos={contactos}
        loading={loading}
        error={error}
        vacioTitulo={esAdmin ? undefined : 'No tienes contactos asignados'}
      />
    </>
  )
}
