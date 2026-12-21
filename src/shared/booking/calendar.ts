import { addDays, daysOfMonth, parseIsoDate, startOfMonth, toIsoDate } from '../format/dates'
import type { DayStatus } from '../ui'

/** How far ahead the booking calendars go (the backend caps a range at 90 days too). */
export const BOOKING_DAYS_AHEAD = 90

/** A day of a public booking calendar, as the backend sends it. Days without service are not sent. */
export interface CalendarDay {
  /** "YYYY-MM-DD" */
  readonly date: string
  readonly status: 'AVAILABLE' | 'FULL'
}

/** A type (not an interface) so it fits URLSearchParams as is. */
export type DateRange = {
  readonly from: string
  readonly to: string
}

/** The whole month that starts on `monthStart`. */
export function monthRange(monthStart: string): DateRange {
  const days = daysOfMonth(monthStart)
  return { from: days[0], to: days[days.length - 1] }
}

/** Months a customer can browse: from today's month to the month of the last bookable day. */
export function bookingMonths(today: string): { readonly first: string; readonly last: string } {
  return {
    first: startOfMonth(today),
    last: startOfMonth(toIsoDate(addDays(parseIsoDate(today), BOOKING_DAYS_AHEAD))),
  }
}

/** Status of each day for the calendar: past days, and days the backend did not send (no service). */
export function dayStatusFrom(
  days: readonly CalendarDay[] | undefined,
  today: string,
): (isoDate: string) => DayStatus {
  const byDate = new Map((days ?? []).map((day) => [day.date, day.status]))
  return (isoDate) => {
    if (isoDate < today) return 'past'
    const status = byDate.get(isoDate)
    if (status === 'AVAILABLE') return 'available'
    if (status === 'FULL') return 'full'
    return 'unavailable'
  }
}
