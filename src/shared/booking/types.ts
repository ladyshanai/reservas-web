import type { BookingStatus } from './bookingStatus'
import type { PaymentOptions } from './paymentMethods'

/** Contact data the customer leaves when booking (there are no customer accounts). */
export interface CustomerContact {
  readonly name: string
  readonly phone: string
  readonly email: string | null
}

/** An automatic message that gives the customer their booking code. Offered only if the company sends them. */
export type ContactChannel = 'WHATSAPP' | 'SMS'

export interface NewCustomer {
  readonly name: string
  readonly phone: string
  readonly email?: string
  /** Left out when the company sends no messages. */
  readonly notifyBy?: ContactChannel
}

/** Common part of every booking (trip, parcel, exclusive trip). */
export interface BookingSummary {
  /** Names the booking. It is not a secret: alone it only shows its status. */
  readonly code: string
  readonly offeringName: string
  readonly date: string
  readonly departureTime: string | null
  readonly route: string | null
  readonly seats: number
  readonly status: BookingStatus
  readonly appliedPrice: number | null
  /** Until when an unpaid booking holds its place (ISO instant), or null if it is quoted. */
  readonly paymentDueAt: string | null
  readonly customer: CustomerContact
}

/** How a payment stands. It is apart from the status of its booking: a confirmed one may be unpaid. */
export type PaymentStatus =
  'PENDING' | 'APPROVED' | 'EXPIRED' | 'TO_REFUND' | 'REFUNDED' | 'DISPUTED'

export type BookingKind = 'DOOR_TO_DOOR' | 'PARCEL' | 'EXCLUSIVE_TRIP'

/** What the backend answers when a booking is created; the details of its kind are not needed here. */
export interface CreatedBooking {
  readonly kind: BookingKind
  readonly booking: BookingSummary
  /** How it can be paid. The panel does not get it: the company already knows. */
  readonly paymentOptions?: PaymentOptions | null
}

/** All that a booking code shows to anyone. */
export interface PublicBooking {
  readonly code: string
  readonly offeringName: string
  readonly date: string
  readonly status: BookingStatus
}

/** Single-use code that gives another browser access to a booking. */
export interface AccessCode {
  readonly accessCode: string
  /** ISO instant. */
  readonly expiresAt: string
}
