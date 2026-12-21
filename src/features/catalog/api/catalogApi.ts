import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { Offering, OfferingRate, Slot } from '../types'

export function getOfferings(signal?: AbortSignal): Promise<Offering[]> {
  return apiRequest<Offering[]>(publicPath('/offerings'), { signal })
}

export function getSlots(
  offeringId: number,
  range: { readonly from: string; readonly to: string },
  signal?: AbortSignal,
): Promise<Slot[]> {
  const query = new URLSearchParams(range)
  return apiRequest<Slot[]>(publicPath(`/offerings/${offeringId}/slots?${query}`), { signal })
}

export function getOfferingRates(
  offeringId: number,
  signal?: AbortSignal,
): Promise<OfferingRate[]> {
  return apiRequest<OfferingRate[]>(publicPath(`/offerings/${offeringId}/rates`), { signal })
}

/** Days of the range with departures: AVAILABLE if one still has seats, FULL if all are full. */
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
