import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Alert, Spinner } from '../../../shared/ui'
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
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    )
  }
  if (isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <Alert tone="error">{error.message}</Alert>
      </div>
    )
  }
  if (!user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={LOGIN_PATH} replace state={{ from }} />
  }
  if (role && user.role !== role) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <h1 className="sr-only">Sin permiso</h1>
        <Alert tone="error">No tenés permiso para ver esta sección.</Alert>
      </div>
    )
  }
  return children
}
