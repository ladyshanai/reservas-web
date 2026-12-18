import { apiRequest, publicPath } from '../../../shared/api'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { AvailableDay, NewExclusiveTrip } from '../types'

/** Without parameters the backend answers from tomorrow up to its maximum (90 days). */
export function getAvailableDays(signal?: AbortSignal): Promise<AvailableDay[]> {
  return apiRequest<AvailableDay[]>(publicPath('/exclusive-trips/available-days'), { signal })
}

export function createExclusiveTrip(trip: NewExclusiveTrip): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/exclusive-trips'), { method: 'POST', body: trip })
}
