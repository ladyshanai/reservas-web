import { ApiError } from '../../../shared/api'
import type { ConflictDetails } from './types'

/** Reads the lists the backend adds to a 409 (bookings in the way, oversold departures). */
export function conflictDetails(error: unknown): ConflictDetails | null {
  if (!(error instanceof ApiError) || error.status !== 409) {
    return null
  }
  const { bookings, slots } = error.problem
  return {
    bookings: Array.isArray(bookings) ? (bookings as ConflictDetails['bookings']) : [],
    slots: Array.isArray(slots) ? (slots as ConflictDetails['slots']) : [],
  }
}
