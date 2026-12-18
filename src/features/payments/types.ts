import type { BookingStatus } from '../../shared/booking/bookingStatus'

export interface Checkout {
  /** Page where the customer pays. */
  readonly checkoutUrl: string
}

/** Result of a payment: only the code and status, never customer data. */
export interface PaymentConfirmation {
  readonly bookingCode: string
  readonly status: BookingStatus
}
