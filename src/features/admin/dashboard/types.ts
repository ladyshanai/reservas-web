import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { AdminSlot } from '../types'

export interface DashboardDeparture {
  readonly slot: AdminSlot
  /** Kind of service it belongs to (see OFFERING_CODES). */
  readonly offeringCode: string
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

export interface DirectPayment {
  readonly bookingId: number
  readonly offeringCode: string
  readonly date: string
  readonly customerName: string
  readonly amount: number
  /** Null if the company made the booking. */
  readonly method: PaymentMethod | null
  /** ISO instant. */
  readonly dueAt: string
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
  /** Cancelled bookings paid online and not refunded: the company decides whether to. */
  readonly doorToDoorCancelledPaid: number
  /** Nearest day with one of them; null when there is none. */
  readonly firstDoorToDoorCancelledPaidDate: string | null
  readonly exclusiveTripCancelledPaid: number
  /** Confirmed parcels nobody marked as picked up, their day already passed. */
  readonly lateParcelPickups: number
  /** Picked up parcels nobody marked as delivered, their day already passed. */
  readonly lateParcelDeliveries: number
  /** Confirmed trips nobody marked as done, their day already passed. */
  readonly unfinishedTrips: number
  /** Requests from when trips were quoted. */
  readonly tripsToReview: number
  /** Unpaid bookings the company collects itself, the first ones to expire first. */
  readonly directPayments: readonly DirectPayment[]
  /** The company offered to pay online and its account stopped working. */
  readonly paymentAccountToReconnect: boolean
  readonly offeringsWithoutRate: readonly { readonly id: number; readonly name: string }[]
}

export interface Dashboard {
  /** Today for the company. */
  readonly date: string
  readonly today: DashboardToday
  readonly pending: DashboardPending
}
