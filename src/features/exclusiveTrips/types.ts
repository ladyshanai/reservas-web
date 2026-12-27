import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { PaymentMethod } from '../../shared/booking/paymentMethods'
import type { NewCustomer } from '../../shared/booking/types'

/** A route the company offers for its exclusive trips. */
export interface TripRoute {
  readonly id: number
  readonly name: string
}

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
  /** Name of the chosen route; null if the company had none to choose. */
  readonly route: string | null
  readonly originAddress: string
  readonly destinationAddress: string
  readonly passengers: number
  readonly flightCode: string | null
  /** Price of the trip (the fixed price, or the old quote). */
  readonly quotedPrice: number | null
}

/** A trip as its customer sees it: without the internal ids of the panel. */
export type CustomerExclusiveTrip = Omit<ExclusiveTrip, 'id' | 'bookingId' | 'bookingCode'>

export interface NewExclusiveTrip {
  readonly date: string
  readonly requestedTime: string
  readonly routeId?: number
  readonly originAddress: string
  readonly destinationAddress: string
  readonly passengers: number
  readonly flightCode?: string
  /** Left out when it is not known: then the API decides. */
  readonly paymentMethod?: PaymentMethod
  readonly customer: NewCustomer
}
