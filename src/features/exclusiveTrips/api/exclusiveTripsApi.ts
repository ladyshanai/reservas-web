import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { RequestIdentity } from '../../../shared/booking/useBookingRequest'
import type { AvailableDay, NewExclusiveTrip, TripRoute } from '../types'

/** Without parameters the backend answers from tomorrow up to the last day the company takes. */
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

/** Empty when the company has none: then the trip is only its addresses. */
export function getTripRoutes(signal?: AbortSignal): Promise<TripRoute[]> {
  return apiRequest<TripRoute[]>(publicPath('/exclusive-trips/routes'), { signal })
}

export function createExclusiveTrip(
  trip: NewExclusiveTrip,
  identity?: RequestIdentity,
): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/exclusive-trips'), {
    method: 'POST',
    body: trip,
    ...identity,
  })
}
