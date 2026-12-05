import { useCallback } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { padreDe, type Modulo } from '../modulos'

/** ¿El usuario actual puede ver/usar un módulo? El administrador siempre puede. */
export function usePermisos() {
  const { perfil, esAdmin, esLiderTci } = useAuth()
  const modulos = perfil?.modulos

  /** Módulo asignado (o administrador). Tener el menú general da acceso a todos sus submódulos. */
  const tieneModulo = useCallback(
    (modulo: Modulo) => {
      if (esAdmin || !modulos) return esAdmin
      const menu = padreDe(modulo)
      return modulos.includes(modulo) || (menu !== null && modulos.includes(menu))
    },
    [esAdmin, modulos]
  )

  /** Acceso al módulo: los líderes de grupos TCI también entran a "Salidas TCI" */
  const puede = useCallback(
    (modulo: Modulo) => tieneModulo(modulo) || (modulo === 'tci' && esLiderTci),
    [tieneModulo, esLiderTci]
  )

  return { puede, tieneModulo, esAdmin, esLiderTci }
}
