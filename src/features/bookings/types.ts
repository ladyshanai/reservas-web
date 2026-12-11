import type { BookingStatus } from '../../shared/booking/bookingStatus'

export interface Booking {
  readonly id: number
  readonly offeringName: string
  readonly date: string
  readonly departureTime: string | null
  readonly route: string | null
  readonly seats: number
  readonly status: BookingStatus
  readonly appliedPrice: number | null
}

export interface NewDoorToDoorBooking {
  readonly slotId: number
  readonly seats: number
  readonly originAddress: string
  readonly destinationAddress: string
  readonly flightCode?: string
}
