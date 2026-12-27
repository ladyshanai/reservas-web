import type { BookingKind } from '../../shared/booking/types'

/** What a booking holds while it waits for its payment. */
export function heldPlace(kind: BookingKind): string {
  return kind === 'EXCLUSIVE_TRIP' ? 'el día' : 'los lugares'
}
