import { safeRedirectPath } from '../../shared/routing/safeRedirect'

/** The only page outside this web app where a customer may be sent to pay. */
const MERCADO_PAGO_ORIGIN = 'https://www.mercadopago.com.ar'

export type CheckoutTarget =
  /** A page of this web app: the payment result, when there is nothing left to pay (or it is simulated). */
  | { readonly kind: 'INTERNAL'; readonly path: string }
  | { readonly kind: 'MERCADO_PAGO'; readonly url: string }

/** Where the browser may go to pay: never any URL just because the server sent it. Null for anything else. */
export function checkoutTarget(url: string): CheckoutTarget | null {
  const path = safeRedirectPath(url, '')
  if (path !== '') {
    return { kind: 'INTERNAL', path }
  }
  return URL.canParse(url) && new URL(url).origin === MERCADO_PAGO_ORIGIN
    ? { kind: 'MERCADO_PAGO', url }
    : null
}
