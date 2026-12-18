import { safeRedirectPath } from '../../shared/routing/safeRedirect'

/**
 * Where the browser may go to pay. For now only pages of this web app (simulated payments);
 * the Mercado Pago integration will add its checkout hosts here, never any URL the server sends.
 * Returns null for anything else.
 */
export function checkoutTarget(url: string): string | null {
  const path = safeRedirectPath(url, '')
  return path === '' ? null : path
}
