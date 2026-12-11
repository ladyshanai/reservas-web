import { apiRequest } from '../../../shared/api'
import { API_BASE_PATH } from '../../../shared/api/config'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { Slot } from '../../catalog'
import type { NewParcel, Parcel } from '../types'

/** Departures that still take parcels: full of passengers or not, but not closed by the company. */
export function getParcelSlots(
  range: { readonly from: string; readonly to: string },
  signal?: AbortSignal,
): Promise<Slot[]> {
  const query = new URLSearchParams(range)
  return apiRequest<Slot[]>(`/parcels/slots?${query}`, { signal })
}

export function createParcel(parcel: NewParcel): Promise<Parcel> {
  return apiRequest<Parcel>('/parcels', { method: 'POST', body: parcel })
}

export function getMyParcels(signal?: AbortSignal): Promise<Parcel[]> {
  return apiRequest<Parcel[]>('/parcels', { signal })
}

export function decideParcel(parcelId: number, status: CustomerDecision): Promise<Parcel> {
  return apiRequest<Parcel>(`/parcels/${parcelId}`, { method: 'PATCH', body: { status } })
}

/** One photo per request, multipart field "photo" (backend contract). */
export function uploadParcelPhoto(parcelId: number, photo: File): Promise<unknown> {
  const form = new FormData()
  form.append('photo', photo, photo.name)
  return apiRequest<unknown>(`/parcels/${parcelId}/photos`, { method: 'POST', body: form })
}

/** Same-origin URL: the browser sends the session cookie, so only the owner (or admin) sees it. */
export function parcelPhotoUrl(parcelId: number, photoId: number): string {
  return `${API_BASE_PATH}/parcels/${parcelId}/photos/${photoId}`
}
