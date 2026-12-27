import { apiRequest, publicPath } from '../../../shared/api'
import type { CalendarDay, DateRange } from '../../../shared/booking/calendar'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { RequestIdentity } from '../../../shared/booking/useBookingRequest'
import type { NewParcel, ParcelSlot } from '../types'

/** Departures of a day that carry parcels, also the ones the company closed to new ones. */
export function getParcelSlots(date: string, signal?: AbortSignal): Promise<ParcelSlot[]> {
  const query = new URLSearchParams({ from: date, to: date, includeClosed: 'true' })
  return apiRequest<ParcelSlot[]>(publicPath(`/parcel-slots?${query}`), { signal })
}

/** Days with departures: AVAILABLE if one still takes parcels, FULL if the company closed all. */
export function getParcelCalendar(range: DateRange, signal?: AbortSignal): Promise<CalendarDay[]> {
  const query = new URLSearchParams(range)
  return apiRequest<CalendarDay[]>(publicPath(`/parcel-calendar?${query}`), { signal })
}

export function createParcel(
  parcel: NewParcel,
  identity?: RequestIdentity,
): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/parcels'), {
    method: 'POST',
    body: parcel,
    ...identity,
  })
}

/** One photo per request, multipart field "photo". */
export function uploadParcelPhoto(code: string, photo: File): Promise<unknown> {
  const form = new FormData()
  form.append('photo', photo, photo.name)
  return apiRequest<unknown>(publicPath(`/parcels/${encodeURIComponent(code)}/photos`), {
    method: 'POST',
    body: form,
  })
}
