import type { PaymentOptions } from '../../shared/booking/paymentMethods'
import type {
  BookingKind,
  BookingSummary,
  PaymentStatus,
  PublicBooking,
} from '../../shared/booking/types'
import type { CustomerExclusiveTrip } from '../exclusiveTrips'
import type { CustomerParcel } from '../parcels'

/** Pick-up and drop-off of a door-to-door trip. */
export interface PassengerTransfer {
  readonly originAddress: string
  readonly destinationAddress: string
  readonly flightCode: string | null
}

/** A booking as its customer sees it: only the details of its kind are set. */
export interface CustomerBooking {
  readonly kind: BookingKind
  readonly booking: BookingSummary
  readonly transfer: PassengerTransfer | null
  readonly parcel: CustomerParcel | null
  readonly exclusiveTrip: CustomerExclusiveTrip | null
  /** Null: no payment was recorded. */
  readonly paymentStatus: PaymentStatus | null
  /** How it can still be paid. Null: it does not wait for its payment. */
  readonly paymentOptions: PaymentOptions | null
  /** Null: it can be cancelled until the departure. */
  readonly cancellation: CancellationNotice | null
}

/** A booking in the list of this browser: what its card shows. */
export interface MyBooking extends PublicBooking {
  readonly time: string
  readonly route: string | null
  /** Null: the company has not set it yet. */
  readonly price: number | null
  /** ISO instant until when it waits for its payment, or null. */
  readonly paymentDueAt: string | null
  readonly paymentStatus: PaymentStatus | null
  /** Still going on, by the calendar of the company. The others are history. */
  readonly upcoming: boolean
}

/** Until when a customer can cancel a booking once it is confirmed. */
export interface CancellationNotice {
  /** Plain date and time of the company, with no time zone: "2026-12-13T03:00:00". */
  readonly until: string
  /** Only the company can cancel it now. */
  readonly isOver: boolean
}

/** What this browser may see of a booking: all of it, or only what its code shows to anyone. */
export type FoundBooking =
  | { readonly access: 'FULL'; readonly booking: CustomerBooking }
  | { readonly access: 'PUBLIC'; readonly booking: PublicBooking }
