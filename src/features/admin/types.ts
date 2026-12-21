import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { CustomerContact } from '../../shared/booking/types'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'

export type SlotStatus = 'ACTIVE' | 'CANCELLED'

export interface AdminSlot {
  readonly id: number
  readonly date: string
  readonly departureTime: string
  readonly route: string | null
  readonly capacity: number
  readonly bookedSeats: number
  readonly status: SlotStatus
}

export interface AdminParcel {
  readonly customer: CustomerContact
  readonly parcel: Parcel
}

export interface AdminExclusiveTrip {
  readonly customer: CustomerContact
  readonly trip: ExclusiveTrip
}

/** One door-to-door booking in the "Puerta a puerta" view, with its departure. */
export interface DoorToDoorBooking {
  readonly bookingId: number
  readonly bookingCode: string
  readonly status: BookingStatus
  readonly seats: number
  readonly customer: CustomerContact
  readonly departureTime: string
  readonly route: string | null
  readonly offeringName: string
  readonly originAddress: string
  readonly destinationAddress: string
  readonly flightCode: string | null
}

/** A departure of the day and whether it still takes parcels (only what the panel uses). */
export interface AgendaSlot {
  readonly slot: AdminSlot
  readonly offeringName: string
  /** The company no longer takes new parcels on this departure. */
  readonly parcelsClosed: boolean
}

/** Departures of one day, for the company's actions on them. */
export interface Agenda {
  readonly date: string
  readonly slots: readonly AgendaSlot[]
}

/** A booking cancelled together with its departure: Carlos calls these customers. */
export interface AffectedBooking {
  readonly bookingId: number
  readonly bookingCode: string
  readonly offeringName: string
  readonly date: string
  readonly departureTime: string | null
  readonly seats: number
  readonly status: BookingStatus
  readonly customerName: string
  readonly customerPhone: string
}

export interface SlotCancellation {
  readonly slot: AdminSlot
  readonly affectedBookings: readonly AffectedBooking[]
}

/** Status changes the company makes on a parcel. */
export type AdminParcelStatus = 'PICKED_UP' | 'COMPLETED' | 'REJECTED'
/** Status changes the company makes on an exclusive trip. */
export type AdminTripStatus = 'COMPLETED' | 'REJECTED' | 'CANCELLED'
