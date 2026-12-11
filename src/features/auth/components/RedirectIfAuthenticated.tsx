import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { redirectTargetFrom } from '../../../shared/routing/safeRedirect'
import { useCurrentUser } from '../hooks/useCurrentUser'

/**
 * Login and sign-up pages make no sense with an active session. It sends the user to the page
 * they came for (the same target the forms use), so both agree right after logging in.
 */
export function RedirectIfAuthenticated({ children }: { readonly children: ReactNode }) {
  const location = useLocation()
  const { data: user } = useCurrentUser()
  return user ? <Navigate to={redirectTargetFrom(location.state)} replace /> : children
}
