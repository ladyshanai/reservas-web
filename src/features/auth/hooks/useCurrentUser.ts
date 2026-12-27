import { useQuery } from '@tanstack/react-query'
import { getCurrentUser } from '../api/authApi'
import { CURRENT_USER_QUERY_KEY } from '../session'

/** Logged-in user, or null. Asked once and cached; login/logout update the cache. */
export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: ({ signal }) => getCurrentUser(signal),
    staleTime: Infinity,
  })
}

/** Only decides what to show: the backend checks the role on every request. */
export function useIsAdmin(): boolean {
  return useCurrentUser().data?.role === 'ADMIN'
}
