import type { AdminSlot } from '../types'

export interface DashboardDeparture {
  readonly slot: AdminSlot
  readonly offeringName: string
}

/** A paid exclusive trip of today. */
export interface DashboardTrip {
  readonly id: number
  readonly departureTime: string
  readonly passengers: number
  readonly originAddress: string
  readonly destinationAddress: string
}

/** Only today; cancelled departures are listed but not counted. */
export interface DashboardToday {
  readonly departureCount: number
  readonly confirmedPassengers: number
  readonly departures: readonly DashboardDeparture[]
  readonly exclusiveTrips: readonly DashboardTrip[]
}

/** Accumulated work, whatever its date. */
export interface DashboardPending {
  readonly parcelsToQuote: number
  readonly doorToDoorPayments: number
  /** Nearest day with one of them; null when there is none. */
  readonly firstDoorToDoorPaymentDate: string | null
  readonly exclusiveTripPayments: number
  /** Payments that came when the booking was no longer standing: the money goes back. */
  readonly doorToDoorRefunds: number
  /** Nearest day with one of them; null when there is none. */
  readonly firstDoorToDoorRefundDate: string | null
  readonly exclusiveTripRefunds: number
  /** Confirmed parcels nobody marked as picked up, their day already passed. */
  readonly lateParcelPickups: number
  /** Picked up parcels nobody marked as delivered, their day already passed. */
  readonly lateParcelDeliveries: number
  /** Confirmed trips nobody marked as done, their day already passed. */
  readonly unfinishedTrips: number
  /** Requests from when trips were quoted. */
  readonly tripsToReview: number
  readonly offeringsWithoutRate: readonly { readonly id: number; readonly name: string }[]
}

export interface Dashboard {
  /** Today for the company. */
  readonly date: string
  readonly today: DashboardToday
  readonly pending: DashboardPending
}
