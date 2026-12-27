import type { PaymentMethod } from '../../shared/booking/paymentMethods'
import type { NewCustomer } from '../../shared/booking/types'

export interface NewDoorToDoorBooking {
  readonly slotId: number
  readonly seats: number
  readonly originAddress: string
  readonly destinationAddress: string
  readonly flightCode?: string
  /** Left out by the panel, and when it is not known: then the API decides. */
  readonly paymentMethod?: PaymentMethod
  readonly customer: NewCustomer
}
