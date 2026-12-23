import type { QueryClient } from '@tanstack/react-query'
import type { CurrentUser } from './types'

export const CURRENT_USER_QUERY_KEY = ['auth', 'current-user'] as const
const SESSION_EXPIRED_KEY = ['auth', 'session-expired'] as const

/**
 * Forgets the logged-in user and everything they loaded; RequireAuth then shows the login page.
 * Does nothing without a user, so a wrong password (also a 401) is not taken for an expired session.
 */
export function expireSession(queryClient: QueryClient): void {
  if (!queryClient.getQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY)) {
    return
  }
  queryClient.setQueryData(SESSION_EXPIRED_KEY, true)
  queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, null)
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] === 'admin' })
}

export function hasSessionExpired(queryClient: QueryClient): boolean {
  return queryClient.getQueryData(SESSION_EXPIRED_KEY) === true
}

export function startSession(queryClient: QueryClient, user: CurrentUser): void {
  queryClient.removeQueries({ queryKey: SESSION_EXPIRED_KEY })
  queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, user)
}
