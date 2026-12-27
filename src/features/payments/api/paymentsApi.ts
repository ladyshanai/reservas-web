import { apiRequest, publicPath } from '../../../shared/api'
import type { Checkout, PaymentConfirmation } from '../types'

function bookingPath(code: string, path: string): string {
  return publicPath(`/bookings/${encodeURIComponent(code)}${path}`)
}

/** Only for a browser that may manage the booking (404 otherwise), as is the confirmation. */
export function startCheckout(code: string, email?: string): Promise<Checkout> {
  return apiRequest<Checkout>(bookingPath(code, '/checkouts'), {
    method: 'POST',
    body: { email },
  })
}

/** The backend asks the payment provider: nothing the browser says counts as a payment. */
export function confirmPayment(code: string): Promise<PaymentConfirmation> {
  return apiRequest<PaymentConfirmation>(bookingPath(code, '/payment-confirmations'), {
    method: 'POST',
  })
}
