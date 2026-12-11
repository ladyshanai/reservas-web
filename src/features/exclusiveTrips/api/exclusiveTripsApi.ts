import { apiRequest } from '../../../shared/api'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { AvailableDay, ExclusiveTrip, NewExclusiveTrip } from '../types'

const BASE = '/exclusive-trips'

/** Without parameters the backend answers from tomorrow up to its maximum (90 days). */
export function getAvailableDays(signal?: AbortSignal): Promise<AvailableDay[]> {
  return apiRequest<AvailableDay[]>(`${BASE}/available-days`, { signal })
}

export function createExclusiveTrip(trip: NewExclusiveTrip): Promise<ExclusiveTrip> {
  return apiRequest<ExclusiveTrip>(BASE, { method: 'POST', body: trip })
}

export function getMyExclusiveTrips(signal?: AbortSignal): Promise<ExclusiveTrip[]> {
  return apiRequest<ExclusiveTrip[]>(BASE, { signal })
}

export function decideExclusiveTrip(
  tripId: number,
  status: CustomerDecision,
): Promise<ExclusiveTrip> {
  return apiRequest<ExclusiveTrip>(`${BASE}/${tripId}`, { method: 'PATCH', body: { status } })
}
