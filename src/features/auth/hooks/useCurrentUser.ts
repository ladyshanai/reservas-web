import { useQuery } from '@tanstack/react-query'
import { getCurrentUser } from '../api/authApi'

export const CURRENT_USER_QUERY_KEY = ['auth', 'current-user'] as const

/** Logged-in user, or null. Asked once and cached; login/logout update the cache. */
export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: ({ signal }) => getCurrentUser(signal),
    staleTime: Infinity,
  })
}
