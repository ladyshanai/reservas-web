import { addDays, daysOfMonth, parseIsoDate, startOfMonth, toIsoDate } from '../format/dates'
import type { DayStatus } from '../ui'

/** The furthest a company can take bookings: how far a calendar goes while its own limit is not known. */
const MAX_DAYS_AHEAD = 90

/** A day of a public booking calendar, as the backend sends it. Days without service are not sent. */
export interface CalendarDay {
  /** "YYYY-MM-DD" */
  readonly date: string
  /** CLOSED: the company does not work that day (it never says why). */
  readonly status: 'AVAILABLE' | 'FULL' | 'CLOSED'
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

/** Every day that can be booked: short enough to ask for it at once. */
export function bookingRange(today: string, daysAhead = MAX_DAYS_AHEAD): DateRange {
  const days = Math.min(daysAhead, MAX_DAYS_AHEAD)
  return { from: today, to: toIsoDate(addDays(parseIsoDate(today), days)) }
}

/** The first day with room, or null if there is none. The backend sends the days in order. */
export function nextAvailableDay(days: readonly CalendarDay[]): string | null {
  return days.find(({ status }) => status === 'AVAILABLE')?.date ?? null
}

/** Months a customer can browse: from today's month to the month of the last bookable day. */
export function bookingMonths(
  today: string,
  daysAhead = MAX_DAYS_AHEAD,
): { readonly first: string; readonly last: string } {
  const { from, to } = bookingRange(today, daysAhead)
  return { first: startOfMonth(from), last: startOfMonth(to) }
}

const DAY_STATUS: Record<CalendarDay['status'], DayStatus> = {
  AVAILABLE: 'available',
  FULL: 'full',
  CLOSED: 'closed',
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
    return status ? DAY_STATUS[status] : 'unavailable'
  }
}
