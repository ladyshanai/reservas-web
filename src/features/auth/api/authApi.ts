import { ApiError, apiRequest, publicPath } from '../../../shared/api'
import { getCompanySlug } from '../../../shared/config/company'
import type { CurrentUser, LinkOwner, LoginCredentials, PasswordChange } from '../types'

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

/** Whose link it is. The key goes in the body: addresses end up in the logs of servers. */
export function getLinkOwner(key: string, signal?: AbortSignal): Promise<LinkOwner> {
  return apiRequest<LinkOwner>(publicPath('/account-links/lookups'), {
    method: 'POST',
    body: { key },
    signal,
  })
}

/** Uses the link up. The backend closes every open session of the account. */
export function choosePassword(choice: { key: string; newPassword: string }): Promise<void> {
  return apiRequest<void>(publicPath('/account-links/password'), { method: 'PUT', body: choice })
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
