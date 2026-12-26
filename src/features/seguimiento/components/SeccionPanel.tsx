import type { ReactNode } from 'react'

interface Props {
  titulo: string
  accion?: ReactNode
  children: ReactNode
}

/** Sección con título (y acción opcional) del panel de seguimiento */
export function SeccionPanel({ titulo, accion, children }: Props) {
  return (
    <section className="border-b border-slate-100 pb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-navy-900">{titulo}</h3>
        {accion}
      </div>
      {children}
    </section>
  )
}
