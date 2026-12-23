import type { BookingStatus } from '../../shared/booking/bookingStatus'

/** Trips are booked at a fixed price; only requests made before that can still be waiting. */
export function isOldRequest(status: BookingStatus): boolean {
  return status === 'REQUESTED' || status === 'QUOTED'
}

/** The company still has something to do with it. */
export function hasTripActions(status: BookingStatus): boolean {
  return status === 'CONFIRMED' || isOldRequest(status)
}

/** What is missing when the next step is not the company's; undefined otherwise. */
export function tripWaitingFor(status: BookingStatus): string | undefined {
  return status === 'PENDING_PAYMENT'
    ? 'Falta que el cliente pague. Si no paga a tiempo, el día se libera.'
    : undefined
}
