import { apiRequest, publicPath } from '../../../shared/api'
import type { BookingAccess } from '../../../shared/booking/types'
import type { Checkout, PaymentConfirmation } from '../types'

function bookingPath(code: string, path: string): string {
  return publicPath(`/bookings/${encodeURIComponent(code)}${path}`)
}

/** The phone proves the booking is the customer's; it goes in the body, never in the URL. */
export function startCheckout({ code, phone }: BookingAccess, email?: string): Promise<Checkout> {
  return apiRequest<Checkout>(bookingPath(code, '/checkouts'), {
    method: 'POST',
    body: { phone, email },
  })
}

/** The backend asks the payment provider: nothing the browser says counts as a payment. */
export function confirmPayment(code: string): Promise<PaymentConfirmation> {
  return apiRequest<PaymentConfirmation>(bookingPath(code, '/payment-confirmations'), {
    method: 'POST',
  })
}
