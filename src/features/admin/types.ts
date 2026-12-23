import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { CustomerContact } from '../../shared/booking/types'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'
import type { BookingResults } from './bookingResults'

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

export interface ParcelSearch {
  /** Customer, phone or booking code; empty for every parcel. */
  readonly text: string
  /** null for any status. */
  readonly status: BookingStatus | null
  /** Travel dates, both included; null leaves that side open. */
  readonly from: string | null
  readonly to: string | null
  /** Starts at 0. */
  readonly page: number
  readonly size: number
}

/** One page of parcels; `page` is the last one when the requested page no longer exists. */
export interface ParcelPage extends BookingResults<AdminParcel> {
  readonly page: number
  readonly size: number
}

/** A day with door-to-door bookings (cancelled and expired ones do not count). */
export interface BookedDay {
  readonly date: string
  readonly bookings: number
}

/** How a customer paid the company directly, outside the online payment. */
export type ManualPaymentMethod = 'CASH' | 'TRANSFER'

export type PaymentStatus =
  'PENDING' | 'APPROVED' | 'EXPIRED' | 'TO_REFUND' | 'REFUNDED' | 'DISPUTED'

/** How the payment of a booking stands; bookings nobody tried to pay have none. */
export interface BookingPayment {
  readonly status: PaymentStatus
  /** Paid through Mercado Pago, not collected by the company in cash or by transfer. */
  readonly online: boolean
  /** The company can give the money back from here. */
  readonly refundable: boolean
}

export interface AdminExclusiveTrip {
  readonly customer: CustomerContact
  readonly trip: ExclusiveTrip
  readonly payment: BookingPayment | null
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
  readonly appliedPrice: number | null
  /** Until when an unpaid booking holds its seats (ISO instant). */
  readonly paymentDueAt: string | null
  readonly payment: BookingPayment | null
}

/** A passenger booking of a departure (cancelled and expired ones are not sent). */
export interface AgendaPassenger {
  readonly bookingId: number
  readonly status: BookingStatus
}

/** A departure of the day and whether it still takes parcels (only what the panel uses). */
export interface AgendaSlot {
  readonly slot: AdminSlot
  readonly offeringName: string
  readonly passengers: readonly AgendaPassenger[]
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
export type AdminParcelStatus = 'PICKED_UP' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'
/** Status changes the company makes on an exclusive trip. */
export type AdminTripStatus = 'COMPLETED' | 'REJECTED' | 'CANCELLED'
