import { useState, type FormEvent } from 'react'
import { KeyRound, Pencil, Trash2 } from 'lucide-react'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { inputClass } from '../../../components/ui/Field'
import { Input } from '../../../components/ui/Input'
import { PasswordInput } from '../../../components/ui/PasswordInput'
import { formatFecha } from '../../../lib/format'
import { ResponsableSelect } from '../../contactos/components/ResponsableSelect'
import { OPCIONES_ROL, type DatosUsuario, type RolUsuario, type Usuario } from '../types'
import { RolBadge } from './RolBadge'

interface Props {
  usuario: Usuario
  esYo: boolean
  guardando: boolean
  onCambiarRol: (rol: RolUsuario) => void
  onActualizar: (datos: DatosUsuario) => Promise<boolean>
  onEliminar: () => void
  onCambiarContrasena: (password: string) => Promise<boolean>
}

export function UsuarioItem({
  usuario,
  esYo,
  guardando,
  onCambiarRol,
  onActualizar,
  onEliminar,
  onCambiarContrasena,
}: Props) {
  function eliminar() {
    const ok = confirm(
      `¿Eliminar a ${usuario.nombre}?

Ya no podrá entrar a la aplicación. Los contactos, llamadas y demás registros que hizo se conservan.`
    )
    if (ok) onEliminar()
  }

  const [modo, setModo] = useState<'ver' | 'editar' | 'contrasena'>('ver')
  const [miembroId, setMiembroId] = useState(usuario.miembro_id ?? '')
  const [aviso, setAviso] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const ok = await onActualizar({
      nombre: String(f.get(`nombre-${usuario.id}`)).trim(),
      telefono: String(f.get(`telefono-${usuario.id}`) ?? '').trim() || null,
      ...(miembroId !== (usuario.miembro_id ?? '') && { miembro_id: miembroId || null }),
    })
    if (ok) setModo('ver')
  }

  async function handleContrasena(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const password = String(new FormData(e.currentTarget).get(`password-${usuario.id}`))
    const ok = await onCambiarContrasena(password)
    if (ok) {
      setModo('ver')
      setAviso(`Contraseña actualizada. Compártela con ${usuario.nombre}: ya puede entrar con ella.`)
    }
  }

  if (modo === 'contrasena')
    return (
      <li className="p-4">
        <form onSubmit={handleContrasena} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <PasswordInput
            label={`Nueva contraseña para ${usuario.nombre}`}
            name={`password-${usuario.id}`}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Mínimo 6 caracteres"
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setModo('ver')}>
              Cancelar
            </Button>
            <Button type="submit" loading={guardando}>
              Guardar
            </Button>
          </div>
        </form>
      </li>
    )

  if (modo === 'editar')
    return (
      <li className="p-4">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input label="Nombre" name={`nombre-${usuario.id}`} defaultValue={usuario.nombre} required />
          <Input label="Teléfono" name={`telefono-${usuario.id}`} type="tel" defaultValue={usuario.telefono ?? ''} />
          <div>
            <ResponsableSelect
              label="Ficha de miembro"
              name={`miembro-${usuario.id}`}
              placeholder="Automática (por correo)"
              value={miembroId}
              onChange={setMiembroId}
            />
            <p className="mt-1 text-xs text-slate-500">El usuario verá los contactos asignados a este miembro.</p>
          </div>
          <div className="flex gap-2 md:items-center md:justify-end">
            <Button type="button" variant="secondary" onClick={() => setModo('ver')}>
              Cancelar
            </Button>
            <Button type="submit" loading={guardando}>
              Guardar
            </Button>
          </div>
        </form>
      </li>
    )

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar nombre={usuario.nombre} />
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-navy-900">
            <span className="truncate">{usuario.nombre}</span>
            {esYo && <span className="text-xs font-normal text-slate-400">(tú)</span>}
            <RolBadge rol={usuario.rol} />
          </p>
          <p className="truncate text-sm text-slate-500">
            {usuario.email ?? '—'}
            {usuario.telefono && ` · ${usuario.telefono}`}
          </p>
          <p className="text-xs text-slate-400">Desde {formatFecha(usuario.created_at)}</p>
          {aviso && <p className="mt-1 text-xs font-medium text-emerald-700">{aviso}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 sm:w-96">
        <select
          aria-label={`Rol de ${usuario.nombre}`}
          className={inputClass}
          value={usuario.rol}
          disabled={guardando}
          onChange={(e) => onCambiarRol(e.target.value as RolUsuario)}
        >
          {OPCIONES_ROL.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Button variant="secondary" onClick={() => {
            setMiembroId(usuario.miembro_id ?? '')
            setModo('editar')
          }} aria-label={`Editar a ${usuario.nombre}`}>
          <Pencil />
          <span className="hidden sm:inline">Editar</span>
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setAviso(null)
            setModo('contrasena')
          }}
          disabled={guardando}
          aria-label={`Cambiar contraseña de ${usuario.nombre}`}
          title="Asignar nueva contraseña"
        >
          <KeyRound />
        </Button>
        {!esYo && (
          <Button
            variant="danger"
            onClick={eliminar}
            disabled={guardando}
            aria-label={`Eliminar a ${usuario.nombre}`}
            title="Eliminar usuario"
          >
            <Trash2 />
          </Button>
        )}
      </div>
    </li>
  )
}
