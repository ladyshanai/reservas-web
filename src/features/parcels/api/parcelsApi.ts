import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { Slot } from '../../catalog'
import type { NewParcel } from '../types'

/** Departures that still take parcels: full of passengers or not, but not closed by the company. */
export function getParcelSlots(
  range: { readonly from: string; readonly to: string },
  signal?: AbortSignal,
): Promise<Slot[]> {
  const query = new URLSearchParams(range)
  return apiRequest<Slot[]>(publicPath(`/parcel-slots?${query}`), { signal })
}

/** Days with departures: AVAILABLE if one still takes parcels, FULL if the company closed all. */
export function getParcelCalendar(range: DateRange, signal?: AbortSignal): Promise<CalendarDay[]> {
  const query = new URLSearchParams(range)
  return apiRequest<CalendarDay[]>(publicPath(`/parcel-calendar?${query}`), { signal })
}

export function createParcel(parcel: NewParcel, idempotencyKey?: string): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/parcels'), {
    method: 'POST',
    body: parcel,
    idempotencyKey,
  })
}
