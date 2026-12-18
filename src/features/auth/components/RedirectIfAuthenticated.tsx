import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ADMIN_PATH } from '../../../shared/routing/paths'
import { redirectTargetFrom } from '../../../shared/routing/safeRedirect'
import { useCurrentUser } from '../hooks/useCurrentUser'

/**
 * The login page makes no sense with an active session. It sends the admin to the page they came
 * for, or to the panel (the same target the form uses), so both agree right after logging in.
 */
export function RedirectIfAuthenticated({ children }: { readonly children: ReactNode }) {
  const location = useLocation()
  const { data: user } = useCurrentUser()
  return user ? <Navigate to={redirectTargetFrom(location.state, ADMIN_PATH)} replace /> : children
}
