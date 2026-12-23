import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { AvailableDay, NewExclusiveTrip } from '../types'

/** Without parameters the backend answers from tomorrow up to its maximum (90 days). */
export function getAvailableDays(signal?: AbortSignal): Promise<AvailableDay[]> {
  return apiRequest<AvailableDay[]>(publicPath('/exclusive-trips/available-days'), { signal })
}

/** Days that take exclusive trips: AVAILABLE if free, FULL if a trip already holds them. */
export function getExclusiveTripCalendar(
  range: DateRange,
  signal?: AbortSignal,
): Promise<CalendarDay[]> {
  const query = new URLSearchParams(range)
  return apiRequest<CalendarDay[]>(publicPath(`/exclusive-trips/calendar?${query}`), { signal })
}

export function createExclusiveTrip(
  trip: NewExclusiveTrip,
  idempotencyKey?: string,
): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/exclusive-trips'), {
    method: 'POST',
    body: trip,
    idempotencyKey,
  })
}
