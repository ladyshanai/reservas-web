import { API_BASE_PATH } from './config'

// Names fixed by Spring Security's CookieCsrfTokenRepository.
const CSRF_COOKIE_NAME = 'XSRF-TOKEN'
export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'

/** Reads the CSRF token from its cookie (not HttpOnly by design, so the SPA can echo it). */
export function readCsrfToken(): string | null {
  const prefix = `${CSRF_COOKIE_NAME}=`
  const entry = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix))
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null
}

let pendingRequest: Promise<void> | null = null

/**
 * Returns the current CSRF token, asking the backend for a new one when the cookie is missing
 * (first visit, or after login/logout, when the backend invalidates it).
 * Concurrent callers share a single request.
 */
export async function getCsrfToken(): Promise<string | null> {
  const token = readCsrfToken()
  if (token) {
    return token
  }
  pendingRequest ??= fetchCsrfCookie().finally(() => {
    pendingRequest = null
  })
  await pendingRequest
  return readCsrfToken()
}

async function fetchCsrfCookie(): Promise<void> {
  await fetch(`${API_BASE_PATH}/csrf-token`, { credentials: 'same-origin' })
}
