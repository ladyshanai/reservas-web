import type { BookingStatus } from '../../shared/booking/bookingStatus'
import { matchesSearch, type SearchableBooking } from './bookingSearch'

/** How many bookings each status has; the ones without any can be left out. */
export type StatusCounts = Readonly<Partial<Record<BookingStatus, number>>>

/** The bookings to show and how many the search found in every status. */
export interface BookingResults<T> {
  readonly items: readonly T[]
  /** All the ones of the chosen status, also those in other pages. */
  readonly total: number
  readonly countByStatus: StatusCounts
}

export interface ListedBooking extends SearchableBooking {
  readonly status: BookingStatus
}

/** Searches and filters a list that is already whole in the browser. */
export function filterBookings<T>(
  all: readonly T[],
  bookingOf: (item: T) => ListedBooking,
  { status, search }: { readonly status: BookingStatus | null; readonly search: string },
): BookingResults<T> {
  const found = all.filter((item) => matchesSearch(bookingOf(item), search))
  const countByStatus: Partial<Record<BookingStatus, number>> = {}
  for (const item of found) {
    const itemStatus = bookingOf(item).status
    countByStatus[itemStatus] = (countByStatus[itemStatus] ?? 0) + 1
  }
  const items = found.filter((item) => status === null || bookingOf(item).status === status)
  return { items, total: items.length, countByStatus }
}

/** Every status together. */
export function totalCount(counts: StatusCounts): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0)
}
