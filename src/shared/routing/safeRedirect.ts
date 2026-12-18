/** Where to go when there is no valid target. */
export const DEFAULT_REDIRECT = '/'

/**
 * Accepts only internal paths ("/admin"), never absolute or protocol-relative URLs
 * ("https://evil.com", "//evil.com", "/\\evil.com"): prevents open redirects.
 */
export function safeRedirectPath(target: unknown, fallback = DEFAULT_REDIRECT): string {
  if (typeof target !== 'string' || !target.startsWith('/')) {
    return fallback
  }
  if (target.startsWith('//') || target.startsWith('/\\')) {
    return fallback
  }
  return target
}

/** Safe target read from a navigation state ({ from }), or the fallback. */
export function redirectTargetFrom(state: unknown, fallback = DEFAULT_REDIRECT): string {
  const from =
    typeof state === 'object' && state !== null ? (state as { from?: unknown }).from : null
  return safeRedirectPath(from, fallback)
}
