import { QueryClient } from '@tanstack/react-query'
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
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: 30_000 },
      mutations: { retry: false },
    },
  })
}
