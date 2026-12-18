import type { BookingKind, BookingSummary } from '../../shared/booking/types'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'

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
  readonly parcel: Parcel | null
  readonly exclusiveTrip: ExclusiveTrip | null
}
