import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { expireSession } from '../features/auth'
import { ApiError } from '../shared/api'

const MAX_RETRIES = 2

/** Retrying makes sense for network or server errors, never for 4xx (it would fail the same way). */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false
  }
  return failureCount < MAX_RETRIES
}

export function createQueryClient(): QueryClient {
  /** The backend no longer knows the session: the panel goes back to the login page. */
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.isUnauthorized) {
      expireSession(client)
    }
  }
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: 30_000 },
      mutations: { retry: false },
    },
  })
  return client
}
