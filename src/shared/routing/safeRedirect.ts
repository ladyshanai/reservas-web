/** Where to go after login when there is no valid target. */
export const DEFAULT_REDIRECT = '/'

/**
 * Accepts only internal paths ("/bookings"), never absolute or protocol-relative URLs
 * ("https://evil.com", "//evil.com", "/\\evil.com"): prevents open redirects.
 */
export function safeRedirectPath(target: unknown): string {
  if (typeof target !== 'string' || !target.startsWith('/')) {
    return DEFAULT_REDIRECT
  }
  if (target.startsWith('//') || target.startsWith('/\\')) {
    return DEFAULT_REDIRECT
  }
  return target
}

/** State that carries where to go back after logging in or signing up. */
export interface RedirectState {
  readonly from: string
}

/** Safe target read from a navigation state ({ from }), or the default. */
export function redirectTargetFrom(state: unknown): string {
  const from =
    typeof state === 'object' && state !== null ? (state as { from?: unknown }).from : null
  return safeRedirectPath(from)
}
