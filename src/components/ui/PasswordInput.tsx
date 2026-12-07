import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Field, inputClass } from './Field'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  name: string
  error?: string
}

/** Campo de contraseña con botón (ojo) para mostrarla u ocultarla */
export function PasswordInput({ label, name, error, className = '', ...rest }: Props) {
  const [visible, setVisible] = useState(false)
  const Icono = visible ? EyeOff : Eye

  return (
    <Field label={label} htmlFor={name} error={error}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          className={`${inputClass} pr-12 ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 hover:text-navy-700 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600"
        >
          <Icono className="h-5 w-5" />
        </button>
      </div>
    </Field>
  )
}
