import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '../../../shared/api'
import { adminKeys } from '../hooks/useAdmin'
import type { Dashboard } from './types'

/** Asked again on every visit; any change made in the panel refreshes it too (see adminKeys.all). */
export function useDashboard() {
  return useQuery({
    queryKey: [...adminKeys.all, 'dashboard'],
    queryFn: ({ signal }) => apiRequest<Dashboard>('/admin/dashboard', { signal }),
    staleTime: 0,
  })
}
