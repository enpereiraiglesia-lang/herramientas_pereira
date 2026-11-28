import { HeartHandshake, IdCard, MapPin, Pencil, Trash2, UserPlus, UserRoundCog, Users } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import type { GrupoMisionConRelaciones } from '../types'

interface Props {
  grupo: GrupoMisionConRelaciones
  onEditar: () => void
  onEliminar: () => void
  onContactos: () => void
}

function Dato({ Icono, label, valor }: { Icono: typeof Users; label: string; valor: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icono className="h-4 w-4 shrink-0 text-slate-400" />
      <span className="text-slate-500">{label}:</span>
      <span className="truncate font-medium text-navy-900">{valor}</span>
    </div>
  )
}

export function GrupoMisionCard({ grupo, onEditar, onEliminar, onContactos }: Props) {
  const total = grupo.totalContactos
  return (
    <article className="flex flex-col rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <header className="flex items-start gap-3 border-b border-slate-100 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
          <HeartHandshake className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-navy-900">{grupo.nombre}</h3>
          {grupo.descripcion && <p className="line-clamp-2 text-sm text-slate-500">{grupo.descripcion}</p>}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <Dato Icono={UserRoundCog} label="Responsable" valor={grupo.responsable?.nombre ?? 'Sin asignar'} />
        {grupo.zona && <Dato Icono={MapPin} label="Zona" valor={grupo.zona} />}
        <button
          type="button"
          onClick={onContactos}
          className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary-50 px-3 text-sm font-semibold text-primary-700 ring-1 ring-inset ring-primary-600/20 transition-colors hover:bg-primary-100"
        >
          <UserPlus className="h-4 w-4" />
          Contactos y miembros
        </button>
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2">
        <button
          type="button"
          onClick={onContactos}
          className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm text-slate-600 transition-colors hover:bg-primary-50 hover:text-primary-700"
        >
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4" />
            <strong className="font-semibold text-navy-900">{total}</strong> contacto{total === 1 ? '' : 's'}
          </span>
          <span className="flex items-center gap-1.5">
            <IdCard className="h-4 w-4" />
            <strong className="font-semibold text-navy-900">{grupo.totalMiembros}</strong> miembro
            {grupo.totalMiembros === 1 ? '' : 's'}
          </span>
        </button>
        <div className="flex gap-1">
          <Button variant="ghost" onClick={onEditar} aria-label={`Editar ${grupo.nombre}`}>
            <Pencil />
          </Button>
          <Button variant="ghost" onClick={onEliminar} aria-label={`Eliminar ${grupo.nombre}`}>
            <Trash2 className="text-rose-600" />
          </Button>
        </div>
      </footer>
    </article>
  )
}
