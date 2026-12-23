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

/** How many of the items each status has. */
export function countStatuses(statuses: readonly BookingStatus[]): StatusCounts {
  const counts: Partial<Record<BookingStatus, number>> = {}
  for (const status of statuses) {
    counts[status] = (counts[status] ?? 0) + 1
  }
  return counts
}

/** Searches and filters a list that is already whole in the browser. */
export function filterBookings<T>(
  all: readonly T[],
  bookingOf: (item: T) => ListedBooking,
  { status, search }: { readonly status: BookingStatus | null; readonly search: string },
): BookingResults<T> {
  const found = all.filter((item) => matchesSearch(bookingOf(item), search))
  const countByStatus = countStatuses(found.map((item) => bookingOf(item).status))
  const items = found.filter((item) => status === null || bookingOf(item).status === status)
  return { items, total: items.length, countByStatus }
}

/** Every status together. */
export function totalCount(counts: StatusCounts): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0)
}
