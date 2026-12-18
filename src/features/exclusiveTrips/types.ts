import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { NewCustomer } from '../../shared/booking/types'

/** OUTBOUND: trip to Capital (ida). RETURN: the company picks the customer up in Capital (búsqueda). */
export type TripDirection = 'OUTBOUND' | 'RETURN'

/** A day that still takes an exclusive trip, with its passenger limit. */
export interface AvailableDay {
  readonly date: string
  readonly maxPassengers: number
}

export interface ExclusiveTrip {
  readonly id: number
  readonly bookingId: number
  readonly bookingCode: string
  readonly status: BookingStatus
  readonly date: string
  readonly requestedTime: string
  /** Only on trips quoted before fixed prices: the time the company agreed. */
  readonly agreedTime: string | null
  readonly direction: TripDirection
  readonly originAddress: string
  readonly destinationAddress: string
  readonly passengers: number
  readonly flightCode: string | null
  /** Price of the trip (the fixed price, or the old quote). */
  readonly quotedPrice: number | null
}

export interface NewExclusiveTrip {
  readonly date: string
  readonly requestedTime: string
  readonly direction: TripDirection
  readonly originAddress: string
  readonly destinationAddress: string
  readonly passengers: number
  readonly flightCode?: string
  readonly customer: NewCustomer
}
