import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { Offering, OfferingRate, Slot } from '../types'

export function getOfferings(signal?: AbortSignal): Promise<Offering[]> {
  return apiRequest<Offering[]>(publicPath('/offerings'), { signal })
}

/** includeFull: also the departures without free seats, to show the whole day. */
export function getSlots(
  offeringId: number,
  range: DateRange,
  includeFull: boolean,
  signal?: AbortSignal,
): Promise<Slot[]> {
  const query = new URLSearchParams({ ...range, ...(includeFull && { includeFull: 'true' }) })
  return apiRequest<Slot[]>(publicPath(`/offerings/${offeringId}/slots?${query}`), { signal })
}

export function getOfferingRates(
  offeringId: number,
  signal?: AbortSignal,
): Promise<OfferingRate[]> {
  return apiRequest<OfferingRate[]>(publicPath(`/offerings/${offeringId}/rates`), { signal })
}

/** Days of the range: AVAILABLE if a departure still has seats, FULL if none has, CLOSED by the company. */
export function getOfferingCalendar(
  offeringId: number,
  range: DateRange,
  signal?: AbortSignal,
): Promise<CalendarDay[]> {
  const query = new URLSearchParams(range)
  return apiRequest<CalendarDay[]>(publicPath(`/offerings/${offeringId}/calendar?${query}`), {
    signal,
  })
}
