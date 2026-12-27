import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { PaymentStatus } from '../../shared/booking/types'

/**
 * What a receipt needs of a booking, whatever its service: each page fills it with what the backend answered.
 * No phones, emails, addresses, flights nor contents of a parcel: a receipt is made to be passed around.
 */
export interface ReceiptBooking {
  readonly code: string
  readonly status: BookingStatus
  readonly service: string
  /** Whole name; the receipt only shows part of it. */
  readonly customerName: string
  readonly date: string
  readonly time: string | null
  /** Where it goes, in general: never a private address. */
  readonly route: string | null
  readonly quantity: { readonly label: string; readonly value: string }
  readonly price: number | null
  /** COMPANY: the system does not record its payment (parcels). Null: no payment was recorded. */
  readonly payment: PaymentStatus | 'COMPANY' | null
}

export interface ReceiptIssuer {
  readonly name: string
  readonly logoUrl: string | null
  readonly initials: string
  /** Published contact, ready to print. */
  readonly contact: readonly string[]
}

export interface ReceiptRow {
  readonly label: string
  readonly value: string
}

/** Everything a receipt says, already written out. */
export interface Receipt {
  readonly issuer: ReceiptIssuer
  readonly code: string
  readonly status: string
  readonly rows: readonly ReceiptRow[]
  /** Public page with the current status of the booking: it goes in the QR. */
  readonly statusUrl: string
  readonly issuedAt: string
  readonly fileName: string
  /** Text to send along: what it is and where to check it, without the customer nor the money. */
  readonly message: string
}
