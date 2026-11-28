import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IdCard, MessageCircle, Phone, PhoneCall, UserMinus, UserPlus, Users } from 'lucide-react'
import { Alert } from '../../../components/ui/Alert'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { Drawer } from '../../../components/ui/Drawer'
import { Spinner } from '../../../components/ui/Spinner'
import { linkWhatsApp, telefonoLimpio } from '../../../lib/format'
import { EstadoBadge } from '../../contactos/components/EstadoBadge'
import { SelectorMembresia } from '../../grupos/components/SelectorMembresia'
import { usePermisos } from '../../permisos/hooks/usePermisos'
import { useDetalleMision } from '../hooks/useMisionFamilia'
import { misionFamiliaService } from '../services/misionFamiliaService'
import type { ContactoDeMision, GrupoMisionConRelaciones, MiembroDeMision } from '../types'

type Pestana = 'contactos' | 'miembros'

interface Props {
  grupo: GrupoMisionConRelaciones
  onCerrar: () => void
  onCambio: () => void
}

const icono = 'flex h-10 w-10 items-center justify-center rounded-lg transition-colors'

function QuitarBoton({ nombre, onClick }: { nombre: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Quitar a ${nombre} del grupo`}
      title="Quitar del grupo"
      className={`${icono} text-rose-600 hover:bg-rose-50`}
    >
      <UserMinus className="h-4 w-4" />
    </button>
  )
}

function FilaContacto({
  c,
  miembros,
  enlace,
  guardando,
  onLlamador,
  onQuitar,
}: {
  c: ContactoDeMision
  miembros: MiembroDeMision[]
  enlace: boolean
  guardando: boolean
  onLlamador: (miembroId: string | null) => void
  onQuitar: () => void
}) {
  const nombre = <span className="block truncate font-medium text-navy-900">{c.nombre}</span>
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-center gap-3">
        <Avatar nombre={c.nombre} />
        <div className="min-w-0 flex-1">
          {enlace ? (
            <Link to={`/contactos/${c.id}`} className="hover:[&_span]:text-primary-700">
              {nombre}
            </Link>
          ) : (
            nombre
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            {c.telefono ?? <span className="text-slate-400">Sin teléfono</span>}
            <EstadoBadge estado={c.estado} />
          </div>
        </div>
        <div className="flex shrink-0 items-center">
          {c.telefono && (
            <>
              <a
                href={`tel:${telefonoLimpio(c.telefono)}`}
                aria-label={`Llamar al ${c.telefono}`}
                title="Llamar"
                className={`${icono} text-primary-600 hover:bg-primary-50`}
              >
                <Phone className="h-4 w-4" />
              </a>
              <a
                href={linkWhatsApp(c.telefono)}
                target="_blank"
                rel="noreferrer"
                aria-label="Escribir por WhatsApp"
                title="WhatsApp"
                className={`${icono} text-emerald-600 hover:bg-emerald-50`}
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </>
          )}
          <QuitarBoton nombre={c.nombre} onClick={onQuitar} />
        </div>
      </div>
      <label className="ml-12 flex items-center gap-2 text-xs text-slate-500">
        <PhoneCall className="h-3.5 w-3.5 shrink-0" />
        <span className="shrink-0">Lo llama:</span>
        <select
          value={c.asignado_a ?? ''}
          disabled={guardando}
          onChange={(e) => onLlamador(e.target.value || null)}
          aria-label={`Miembro que llama a ${c.nombre}`}
          className={`min-h-9 min-w-0 flex-1 rounded-md border px-2 text-sm ${
            c.asignado_a ? 'border-slate-300 text-navy-900' : 'border-amber-300 bg-amber-50 text-amber-800'
          }`}
        >
          <option value="">Sin asignar</option>
          {miembros.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nombre}
            </option>
          ))}
          {/* Por si quien lo llama ya no está entre los miembros del grupo */}
          {c.llamador && !miembros.some((m) => m.id === c.llamador?.id) && (
            <option value={c.llamador.id}>{c.llamador.nombre}</option>
          )}
        </select>
      </label>
    </li>
  )
}

/** Contactos y miembros de un grupo de Misión Familia */
export function GrupoMisionDrawer({ grupo, onCerrar, onCambio }: Props) {
  const d = useDetalleMision(grupo.id, onCambio)
  const { puede } = usePermisos()
  const [pestana, setPestana] = useState<Pestana>('contactos')
  const [agregando, setAgregando] = useState(false)
  const sinLlamador = d.contactos.filter((c) => !c.asignado_a).length

  const pestanas: { valor: Pestana; label: string; total: number; Icono: typeof Users }[] = [
    { valor: 'contactos', label: 'Contactos', total: d.contactos.length, Icono: Users },
    { valor: 'miembros', label: 'Miembros', total: d.miembros.length, Icono: IdCard },
  ]

  async function cerrarSiOk(p: Promise<boolean>) {
    const ok = await p
    if (ok) setAgregando(false)
    return ok
  }

  return (
    <Drawer
      abierto
      titulo={grupo.nombre}
      subtitulo={`Responsable: ${grupo.responsable?.nombre ?? 'sin asignar'}`}
      onCerrar={onCerrar}
    >
      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Integrantes del grupo" className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {pestanas.map(({ valor, label, total, Icono }) => (
            <button
              key={valor}
              role="tab"
              type="button"
              aria-selected={pestana === valor}
              onClick={() => {
                setPestana(valor)
                setAgregando(false)
              }}
              className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors ${
                pestana === valor ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-500 hover:text-navy-900'
              }`}
            >
              <Icono className="h-4 w-4" />
              {label}
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  pestana === valor ? 'bg-primary-50 text-primary-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {total}
              </span>
            </button>
          ))}
        </div>

        {d.saveError && <Alert>{d.saveError}</Alert>}

        {agregando ? (
          pestana === 'contactos' ? (
            <SelectorMembresia
              grupoId={grupo.id}
              cargar={() => misionFamiliaService.opcionesContactos()}
              tipoGrupo="grupo de Misión Familia"
              placeholder="Buscar contacto por nombre o teléfono"
              textoBoton={(n) => (n ? `Agregar ${n} contacto${n === 1 ? '' : 's'}` : 'Agregar contactos')}
              guardando={d.guardando}
              onAgregar={(ids) => cerrarSiOk(d.agregarContactos(ids))}
              onCancelar={() => setAgregando(false)}
            />
          ) : (
            <SelectorMembresia
              grupoId={grupo.id}
              cargar={() => misionFamiliaService.opcionesMiembros(grupo.id)}
              tipoGrupo="grupo de Misión Familia"
              placeholder="Buscar miembro de la iglesia"
              textoBoton={(n) => (n ? `Agregar ${n} miembro${n === 1 ? '' : 's'}` : 'Agregar miembros')}
              guardando={d.guardando}
              onAgregar={(ids) => cerrarSiOk(d.agregarMiembros(ids))}
              onCancelar={() => setAgregando(false)}
            />
          )
        ) : (
          <Button
            fullWidth
            onClick={() => {
              d.limpiarError()
              setAgregando(true)
            }}
          >
            <UserPlus />
            {pestana === 'contactos' ? 'Agregar contactos' : 'Agregar miembros'}
          </Button>
        )}

        {pestana === 'contactos' && !agregando && (
          <p className="text-xs text-slate-500">
            Al agregar un contacto, el miembro que tiene asignado para llamarlo entra al grupo.
            {sinLlamador > 0 && (
              <span className="font-medium text-amber-700">
                {' '}
                {sinLlamador} sin quién lo llame.
              </span>
            )}
          </p>
        )}

        {d.loading && d.contactos.length + d.miembros.length === 0 ? (
          <Spinner />
        ) : d.error ? (
          <Alert>{d.error}</Alert>
        ) : pestana === 'contactos' ? (
          d.contactos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
              Aún no hay contactos en este grupo.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {d.contactos.map((c) => (
                <FilaContacto
                  key={c.id}
                  c={c}
                  miembros={d.miembros}
                  enlace={puede('contactos')}
                  guardando={d.guardando}
                  onLlamador={(id) => void d.asignarLlamada(c.id, id)}
                  onQuitar={() => confirm(`¿Quitar a ${c.nombre} de ${grupo.nombre}?`) && d.quitarContacto(c.id)}
                />
              ))}
            </ul>
          )
        ) : d.miembros.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
            Aún no hay miembros en este grupo.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {d.miembros.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2.5">
                <Avatar nombre={m.nombre} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy-900">{m.nombre}</p>
                  <p className="flex flex-wrap gap-x-2 text-xs text-slate-500">
                    <span>
                      Llama a {m.contactosAsignados} contacto{m.contactosAsignados === 1 ? '' : 's'}
                    </span>
                    {grupo.responsable_id === m.id && <span className="font-medium text-primary-700">· Responsable</span>}
                  </p>
                </div>
                <QuitarBoton
                  nombre={m.nombre}
                  onClick={() =>
                    confirm(
                      m.contactosAsignados
                        ? `${m.nombre} llama a ${m.contactosAsignados} contacto(s) del grupo; seguirá asignado a ellos. ¿Quitarlo de ${grupo.nombre}?`
                        : `¿Quitar a ${m.nombre} de ${grupo.nombre}?`
                    ) && d.quitarMiembro(m.id)
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Drawer>
  )
}
