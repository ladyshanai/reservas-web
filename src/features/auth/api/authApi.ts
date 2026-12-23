import { ApiError, apiRequest } from '../../../shared/api'
import { getCompanySlug } from '../../../shared/config/company'
import type { CurrentUser, LoginCredentials, PasswordChange } from '../types'

export function login(credentials: LoginCredentials): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/sessions', {
    method: 'POST',
    body: { companySlug: getCompanySlug(), ...credentials },
  })
}

export function logout(): Promise<void> {
  return apiRequest<void>('/sessions/current', { method: 'DELETE' })
}

/** The backend also closes the sessions open on other devices. */
export function changePassword(change: PasswordChange): Promise<void> {
  return apiRequest<void>('/users/me/password', { method: 'PUT', body: change })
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
