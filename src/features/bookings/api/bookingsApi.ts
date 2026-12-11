import { apiRequest } from '../../../shared/api'
import type { Booking, NewDoorToDoorBooking } from '../types'

export function createDoorToDoorBooking(booking: NewDoorToDoorBooking): Promise<Booking> {
  return apiRequest<Booking>('/bookings', { method: 'POST', body: booking })
}

/** Every booking of the customer: trips, parcels and exclusive trips. */
export function getMyBookings(signal?: AbortSignal): Promise<Booking[]> {
  return apiRequest<Booking[]>('/bookings', { signal })
}

export function cancelBooking(bookingId: number): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${bookingId}`, {
    method: 'PATCH',
    body: { status: 'CANCELLED' },
  })
}
