import type { BookingStatus } from '../../shared/booking/bookingStatus'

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
  readonly status: BookingStatus
  readonly date: string
  readonly requestedTime: string
  /** Set by the company when it quotes: the requested time or another one. */
  readonly agreedTime: string | null
  readonly direction: TripDirection
  readonly originAddress: string
  readonly destinationAddress: string
  readonly passengers: number
  readonly flightCode: string | null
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
}
