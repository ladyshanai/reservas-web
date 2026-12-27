/** The only page outside this web app where an admin may be sent to connect the account. */
const MERCADO_PAGO_ORIGIN = 'https://auth.mercadopago.com'

/** Never any URL just because the server sent it. */
export function isConnectionPage(url: string): boolean {
  return URL.canParse(url) && new URL(url).origin === MERCADO_PAGO_ORIGIN
}
