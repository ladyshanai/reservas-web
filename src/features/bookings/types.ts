import type { NewCustomer } from '../../shared/booking/types'

export interface NewDoorToDoorBooking {
  readonly slotId: number
  readonly seats: number
  readonly originAddress: string
  readonly destinationAddress: string
  readonly flightCode?: string
  readonly customer: NewCustomer
}
