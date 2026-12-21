import type { BookingStatus } from './bookingStatus'

/** Contact data the customer leaves when booking (there are no customer accounts). */
export interface CustomerContact {
  readonly name: string
  readonly phone: string
  readonly email: string | null
}

/** Where the customer receives their booking code. */
export type ContactChannel = 'WHATSAPP' | 'SMS'

export interface NewCustomer {
  readonly name: string
  readonly phone: string
  readonly email?: string
  readonly notifyBy: ContactChannel
}

/** Common part of every booking (trip, parcel, exclusive trip). */
export interface BookingSummary {
  readonly id: number
  /** What the customer keeps to look the booking up later. */
  readonly code: string
  readonly offeringName: string
  readonly date: string
  readonly departureTime: string | null
  readonly route: string | null
  readonly seats: number
  readonly status: BookingStatus
  readonly appliedPrice: number | null
  /** Until when an unpaid booking holds its place (ISO instant), or null if it is not paid online. */
  readonly paymentDueAt: string | null
  readonly customer: CustomerContact
}

export type BookingKind = 'DOOR_TO_DOOR' | 'PARCEL' | 'EXCLUSIVE_TRIP'

/** What the backend answers when a booking is created; the details of its kind are not needed here. */
export interface CreatedBooking {
  readonly kind: BookingKind
  readonly booking: BookingSummary
}

/** Code + phone: the only way a customer reaches a booking. */
export interface BookingAccess {
  readonly code: string
  readonly phone: string
}
