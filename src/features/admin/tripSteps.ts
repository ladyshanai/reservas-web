import type { BookingStatus } from '../../shared/booking/bookingStatus'

/** Trips are booked at a fixed price; only requests made before that can still be waiting. */
export function isOldRequest(status: BookingStatus): boolean {
  return status === 'REQUESTED' || status === 'QUOTED'
}

/** The company still has something to do with it. */
export function hasTripActions(status: BookingStatus): boolean {
  return status === 'CONFIRMED' || isOldRequest(status)
}
