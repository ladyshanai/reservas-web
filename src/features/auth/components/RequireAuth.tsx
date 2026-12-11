import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Alert } from '../../../shared/ui'
import { useCurrentUser } from '../hooks/useCurrentUser'
import type { Role } from '../types'
import { LOGIN_PATH } from '../paths'

export interface RequireAuthProps {
  readonly children: ReactNode
  /** When set, users with another role see a "no access" message. */
  readonly role?: Role
}

/**
 * Shows its children only to logged-in users (and, optionally, with the given role).
 * This is a usability guard: the backend is what actually enforces access.
 */
export function RequireAuth({ children, role }: RequireAuthProps) {
  const location = useLocation()
  const { data: user, isPending, isError, error } = useCurrentUser()

  if (isPending) {
    return <p className="text-slate-600">Cargando…</p>
  }
  if (isError) {
    return <Alert tone="error">{error.message}</Alert>
  }
  if (!user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={LOGIN_PATH} replace state={{ from }} />
  }
  if (role && user.role !== role) {
    return <Alert tone="error">No tenés permiso para ver esta sección.</Alert>
  }
  return children
}
