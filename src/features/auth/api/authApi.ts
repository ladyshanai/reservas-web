import { ApiError, apiRequest } from '../../../shared/api'
import { getCompanySlug } from '../../../shared/config/company'
import type { CurrentUser, LoginCredentials, Registration } from '../types'

export function login(credentials: LoginCredentials): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/sessions', {
    method: 'POST',
    body: { companySlug: getCompanySlug(), ...credentials },
  })
}

export function register(registration: Registration): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/users', {
    method: 'POST',
    body: { companySlug: getCompanySlug(), ...registration },
  })
}

export function logout(): Promise<void> {
  return apiRequest<void>('/sessions/current', { method: 'DELETE' })
}

/** Returns null when there is no active session. */
export async function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  try {
    return await apiRequest<CurrentUser>('/users/me', { signal })
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      return null
    }
    throw error
  }
}
